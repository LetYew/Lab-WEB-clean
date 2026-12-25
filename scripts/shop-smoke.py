from playwright.sync_api import sync_playwright
from accessibility import check_accessibility
import os, secrets, subprocess, tempfile, time, shutil, sys
from pathlib import Path

base = 'http://127.0.0.1:4324'
lab = Path('lab3-secure')
live = '--live' in sys.argv
env = dict(os.environ, COOKIE_SECURE='false')
for key in ('SESSION_SECRET','USER1_PASSWORD','USER2_PASSWORD','ADMIN_PASSWORD'):
    env[key] = secrets.token_hex(24)

def start():
    preload = [] if live else ['-r','../scripts/mock.cjs']
    process = subprocess.Popen(['node',*preload,'node_modules/next/dist/bin/next','start',str(project),'-H','127.0.0.1','-p','4324'],cwd=lab,env=env)
    time.sleep(2)
    assert process.poll() is None
    return process

def login(name):
    page = browser.new_context(base_url=base).new_page()
    page.set_default_timeout(24000 if live else 6000)
    page.goto('/login')
    page.locator('[name=username]').fill(name)
    page.locator('[name=password]').fill(env[name.upper()+'_PASSWORD'])
    page.locator('main button').click()
    page.locator('main').get_by_text('Корзины покупателей' if name=='admin' else 'Мои корзины').wait_for()
    print('login', name,flush=True)
    return page

def widths(page, name):
    for width in (360,768,1024,1440,1920):
        page.set_viewport_size({'width':width,'height':890})
        page.wait_for_timeout(100)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(name,width)
        assert page.evaluate("Array.from(document.querySelectorAll('.table-wrap,dialog[open]')).every(n=>n.scrollWidth<=n.clientWidth+1)"),(name,width,'table')
        if name=='operator':
            field=page.get_by_label('Поиск покупателя')
            field.click()
            page.get_by_role('option',name='Emily Johnson · ID 1',exact=True).wait_for()
            assert page.locator('.dropdown').evaluate('(el)=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}')
            field.press('Escape')
            assert not page.locator('.dropdown').count()
        if width in (360,1440):
            check_accessibility(page,name+str(width))
            page.screenshot(path='ui-'+name+str(width)+'.png')
        print(name,width,flush=True)

def create(page, number):
    page.get_by_text('Создать корзину').click()
    page.get_by_text('+ Добавить товар').click()
    assert not page.get_by_label('Поиск покупателя').count()
    page.locator('dialog tbody button').first.wait_for()
    if number==2:
        widths(page,'dialog')
        page.keyboard.press('Escape')
        assert page.evaluate("document.activeElement.innerText.includes('Добавить товар')")
        page.get_by_text('+ Добавить товар').click()
    page.locator('dialog tbody button').first.click()
    page.get_by_text('Сохранить корзину').click()
    page.wait_for_url('**/carts/'+str(number))
    page.get_by_text('1 шт.',exact=True).wait_for()

def edit(page, quantity):
    page.get_by_text('Изменить',exact=True).click()
    page.locator('input[type=number]').fill(str(quantity))
    page.get_by_text('Сохранить корзину').click()
    page.get_by_text(str(quantity)+' шт.',exact=True).wait_for()

def delete(page):
    page.get_by_text('Удалить',exact=True).click()
    page.get_by_text('Подтвердить').click()
    page.wait_for_url('**/carts')

with tempfile.TemporaryDirectory(dir=lab,prefix='.smoke-') as directory, sync_playwright() as pw:
    project = Path(directory).resolve()
    shutil.copytree(lab/'.next',project/'.next',ignore=shutil.ignore_patterns('cache','trace'))
    env['CART_DB_PATH']=str(project/'shop.sqlite')
    migration='--migration' in sys.argv
    if migration:
        env['SHOP_COPY']='1'
        import sqlite3, json
        with sqlite3.connect((lab/'.data/carts.sqlite').resolve().as_uri()+'?mode=ro',uri=True) as source:
            target=sqlite3.connect(env['CART_DB_PATH'])
            source.backup(target)
            target.close()
        source.close()
        def snapshot():
            db=sqlite3.connect(env['CART_DB_PATH'])
            version=db.execute('PRAGMA user_version').fetchone()[0]
            state=json.loads(db.execute('SELECT state FROM shop WHERE id=1').fetchone()[0])
            db.close()
            return version,state
        version,before=snapshot()
    server=start()
    try:
        browser=pw.chromium.launch(channel='msedge',headless=True)
        if migration:
            operator=login('admin')
            assert operator.request.get('/api/carts?id=2').ok
            updated,after=snapshot()
            assert updated==2
            if version==1:
                assert len(before[0])==len(after[0])
                for (old,cart),(new,changed) in zip(before[0],after[0]):
                    assert new>0 and (new%2==0 if old<0 else new==2*old-1)
                    assert changed==dict(cart,id=new,**({'externalId':old} if old>0 else {}))
                assert after[1]==[2*n-1 for n in before[1]]
            else:
                assert before==after
            print('SQLite copy verified',version,updated,'records',len(after[0]),'deletions',len(after[1]))
            browser.close()
            raise SystemExit(0)
        guest=browser.new_context(base_url=base).new_page()
        guest.goto('/')
        guest.locator('h1').wait_for()
        guest.locator('tbody tr').first.wait_for()
        widths(guest,'catalog')
        guest.get_by_label('Поиск товара').fill('1')
        guest.get_by_text('Найти',exact=True).click()
        guest.get_by_text('Найдено товаров: 1',exact=True).wait_for()
        assert 'q=1' in guest.url
        guest.get_by_text('Сбросить').click()
        if live:
            guest.locator('tbody tr').nth(9).wait_for()
            guest.get_by_label('Категория').select_option('beauty')
            guest.get_by_text('Найдено товаров: 5',exact=True).wait_for()
            guest.get_by_label('Сортировка').select_option('priceDesc')
            guest.wait_for_url('**/*sort=priceDesc*')
            guest.locator('tbody tr').first.wait_for()
            assert guest.locator('tbody tr').count()==5
            guest.get_by_text('Сбросить').click()
            guest.locator('tbody tr').nth(9).wait_for()
            guest.get_by_label('Товаров на странице').select_option('20')
            guest.locator('tbody tr').nth(19).wait_for()
            guest.get_by_label('Следующая страница').click()
            guest.wait_for_url('**/*page=2*')
            guest.locator('tbody tr').nth(19).wait_for()
        assert guest.request.get('/api/carts').status==401
        guest.goto('/carts')
        guest.wait_for_url('**/login')
        first=login('user1')
        widths(first,'buyer')
        create(first,2)
        edit(first,4)
        second=login('user2')
        create(second,4)
        assert first.request.get('/api/users').status==403
        for query in ('userId=2','id=4'):
            assert first.request.get('/api/carts?'+query).status==403
        for path in ('/carts/4','/carts/4/edit'):
            first.goto(path)
            first.wait_for_url('**/access-denied')
        operator=login('admin')
        widths(operator,'operator')
        combo=operator.get_by_label('Поиск покупателя')
        combo.click()
        combo.fill('1')
        operator.get_by_role('option',name='Emily Johnson · ID 1',exact=True).wait_for()
        combo.press('ArrowDown')
        combo.press('Enter')
        assert 'Emily' in combo.input_value()
        operator.get_by_text('Найти',exact=True).click()
        operator.wait_for_url('**/*userId=1*')
        assert not operator.get_by_text('№ 4',exact=True).count()
        operator.get_by_text('Сбросить').click()
        operator.get_by_text('№ 4',exact=True).wait_for()
        operator.get_by_text('№ 2',exact=True).click()
        operator.get_by_text('4 шт.',exact=True).wait_for()
        edit(operator,6)
        server.terminate()
        server.wait(timeout=10)
        server=start()
        first.goto('/carts/2')
        first.get_by_text('6 шт.',exact=True).wait_for()
        delete(first)
        operator.goto('/carts')
        operator.get_by_text('№ 4',exact=True).wait_for()
        assert not operator.get_by_text('№ 2',exact=True).count()
        operator.get_by_text('№ 4',exact=True).click()
        operator.get_by_text('Состав корзины',exact=True).wait_for()
        delete(operator)
        assert second.request.get('/api/carts?id=4').json()['total']==0
        browser.close()
        print('PASS shop CRUD, isolation, restart, HTTP', 'live' if live else 'mock')
    finally:
        server.terminate()
        server.wait(timeout=10)
