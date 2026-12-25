from accessibility import check_accessibility, check_navigation
from playwright.sync_api import sync_playwright
import subprocess, time, pathlib
pathlib.Path('docs/screens').mkdir(exist_ok=True)
server = subprocess.Popen(['node', 'node_modules/vite/bin/vite.js', 'preview', '--port', '4281', '--host', '127.0.0.1'], cwd='lab1-react')
try:
    time.sleep(2)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', headless=True)
        page = browser.new_page()
        page.set_default_timeout(5000)
        page.goto('http://127.0.0.1:4281/carts')
        for name in ['list', 'edit']:
            page.wait_for_selector('tbody' if name == 'list' else '.quantity')
            for w in [360, 768, 1024, 1440]:
                page.set_viewport_size({'width': w, 'height': 850})
                if w in (360,1440): check_accessibility(page, name+str(w))
                page.screenshot(path=f'docs/screens/{name}-{w}.png')
                print(name, w, page.evaluate('document.documentElement.scrollWidth'))
            if name == 'list':
                page.get_by_text('Изменить', exact=True).first.click()
        page.locator('input[type=number]').first.fill('8')
        check_navigation(page)
        page.get_by_text('Сохранить корзину').click()
        page.wait_for_selector('.item')
        page.reload()
        page.get_by_text('8 шт.', exact=True).first.wait_for()
        page.get_by_text('Удалить', exact=True).click()
        page.keyboard.press('Escape')
        page.get_by_text('Удалить', exact=True).click()
        page.get_by_text('Подтвердить').click()
        page.wait_for_selector('tbody')
        page.get_by_text('+ Новая корзина').click()
        page.locator('fieldset select').select_option('1')
        page.get_by_text('+ Добавить товар').click()
        page.locator('.pick').first.click()
        page.get_by_text('Сохранить корзину').click()
        page.wait_for_selector('.item')
        print('CRUD OK')
        browser.close()
finally:
    server.terminate()
