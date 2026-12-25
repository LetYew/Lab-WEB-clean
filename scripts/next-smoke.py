from accessibility import check_accessibility, check_navigation
from playwright.sync_api import sync_playwright
import subprocess, time, pathlib, os, secrets, sys, tempfile, shutil
lab = sys.argv[1]
if lab == 'lab3-secure':
    raise SystemExit(subprocess.call([sys.executable,'scripts/shop-smoke.py',*sys.argv[2:]]))
if lab not in ('lab2-next','lab3-secure'):
    raise SystemExit('Укажите lab2-next или lab3-secure')
env = {**os.environ, **{key: secrets.token_hex(24) for key in ['SESSION_SECRET', 'USER_PASSWORD', 'ADMIN_PASSWORD']}}
live = '--live' in sys.argv
preload = [] if live else ['-r', '../scripts/mock.cjs']
# Keep Next's persistent fetch cache separate for live and simulated runs.
workspace = tempfile.TemporaryDirectory(dir=lab, prefix='.smoke-')
project = pathlib.Path(workspace.name).resolve()
shutil.copytree(pathlib.Path(lab) / '.next', project / '.next', ignore=shutil.ignore_patterns('cache', 'trace'))
server = subprocess.Popen(['node', *preload, 'node_modules/next/dist/bin/next', 'start', str(project), '-p', '4323', '-H', '127.0.0.1'], cwd=lab, env=env)
try:
    time.sleep(2)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', headless=True)
        page = browser.new_page()
        page.set_default_timeout(35000 if live else 8000)
        page.on('pageerror', lambda e: print(str(e)[:180]))
        page.goto('http://127.0.0.1:4323/carts')
        page.wait_for_selector('tbody')
        if lab.startswith('lab3'):
            assert not page.get_by_text('Удалить', exact=True).count()
            page.get_by_text('Войти', exact=True).click()
            check_accessibility(page,'login')
            page.locator('[name=username]').fill('admin')
            page.locator('[name=password]').fill(env['ADMIN_PASSWORD'])
            page.locator('main button').click()
            page.wait_for_selector('tbody')
            page.reload()
            page.wait_for_selector('tbody')
        if not live:
            assert page.locator('tbody tr').count() == 1
        if live:
            page.get_by_text('#7', exact=True).wait_for()
            response = page.request.get('http://127.0.0.1:4323/api/carts?limit=50')
            assert response.ok, response.status
            carts = response.json()['carts']
            for cart_id in (7, 38):
                lines = next(cart['products'] for cart in carts if cart['id'] == cart_id)
                assert len(lines) == len({line['id'] for line in lines})
            print('Live API carts 7 and 38 OK', flush=True)
        for w in [360, 768, 1024, 1440]:
            page.set_viewport_size({'width': w, 'height': 850})
            if w in (360,1440): check_accessibility(page, lab+str(w))
            if live: page.screenshot(path=f'docs/screens/{lab}-{w}.png')
            print(lab, w, page.evaluate('document.documentElement.scrollWidth'))
        page.get_by_text('+ Новая корзина').click()
        page.locator('fieldset select').select_option('1')
        page.get_by_text('+ Добавить товар').click()
        page.locator('.pick').first.click()
        page.get_by_text('Сохранить корзину').click()
        page.wait_for_url('**/carts/-1')
        page.reload()
        page.get_by_text('Изменить', exact=True).click()
        page.locator('input[type=number]').fill('4')
        check_accessibility(page,lab+'-edit')
        check_navigation(page)
        page.get_by_text('Сохранить корзину').click()
        page.get_by_text('4 шт.', exact=True).wait_for()
        page.get_by_text('Удалить', exact=True).click()
        check_accessibility(page,'confirmation')
        page.get_by_text('Подтвердить').click()
        page.wait_for_selector('tbody')
        assert not page.get_by_text('#-1', exact=True).count()
        if lab.startswith('lab3'):
            page.get_by_text('Выйти', exact=True).click()
            page.get_by_text('Войти', exact=True).wait_for()
        print('CRUD OK', lab)
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
    workspace.cleanup()
