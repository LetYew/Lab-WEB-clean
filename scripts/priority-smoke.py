# Run from the repository root after building labs 1 and 3.
import os
import secrets
import shutil
import subprocess
import tempfile
from contextlib import contextmanager
from pathlib import Path
from time import sleep

from playwright.sync_api import sync_playwright


@contextmanager
def server(lab, args, env=None):
    process = subprocess.Popen(['node', *args], cwd=lab, env=env)
    try:
        sleep(2)
        assert process.poll() is None
        yield
    finally:
        process.terminate()
        process.wait(timeout=10)


def storage_checks(page):
    base = 'http://127.0.0.1:4282/carts'
    page.goto(base)
    page.evaluate("localStorage.setItem('cartmanager.v2', '{bad')")
    for suffix in ['', '/1', '/new', '/1/edit']:
        page.goto(base + suffix)
        page.get_by_text('Доступен только просмотр', exact=False).first.wait_for()
        assert not page.locator('fieldset').count()
        for label in ['+ Новая корзина', 'Удалить', 'Изменить']:
            assert not page.get_by_text(label, exact=True).count()
        if suffix in ['/new', '/1/edit']:
            page.get_by_text('Редактор недоступен').wait_for()

    def recover(decision):
        page.get_by_text('Восстановить демо-данные').click()
        page.locator('dialog').get_by_text(decision).click()
        page.locator('dialog').wait_for(state='detached')

    recover('Отмена')
    assert page.evaluate("localStorage.getItem('cartmanager.v2')") == '{bad'
    page.evaluate('''() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function () {
            Storage.prototype.setItem = original;
            throw new DOMException('quota', 'QuotaExceededError');
        };
    }''')
    recover('Подтвердить')
    page.get_by_text('Не удалось восстановить', exact=False).first.wait_for()
    assert not page.locator('fieldset').count()
    assert not page.get_by_text('Данные восстановлены').count()
    assert page.evaluate("localStorage.getItem('cartmanager.v2')") == '{bad'
    recover('Подтвердить')
    page.get_by_text('Данные восстановлены').wait_for()
    page.locator('fieldset').wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('cartmanager.v2')).carts.length") == 24
    page.goto(base)
    page.get_by_text('Удалить', exact=True).first.click()
    page.get_by_text('Подтвердить').click()
    page.get_by_text('Найдено: 23').wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('cartmanager.v2')).carts.length") == 23
    print('Storage OK', flush=True)


def access_checks(page, env):
    base = 'http://127.0.0.1:4324'
    for path in ['/carts/new', '/carts/1/edit']:
        page.goto(base + path)
        page.wait_for_url(base + '/login')
    for path in ['/api/carts', '/api/products?q=lip', '/api/users?q=em']:
        assert page.request.get(base + path).status == (200 if 'products' in path else 401)

    def login(tab, name):
        tab.goto(base + '/login')
        tab.locator('[name=username]').fill(name)
        tab.locator('[name=password]').fill(env[name.upper() + '_PASSWORD'])
        tab.locator('main button').click()
        tab.wait_for_url(base+'/carts')
        tab.locator('main h1').wait_for()

    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script('''window.addEventListener('DOMContentLoaded', () => {
        new MutationObserver(() => {
            if (/Не удалось (сохранить|удалить)/.test(document.body.innerText))
                sessionStorage.setItem('falseError', 'yes');
        }).observe(document.body, {childList:true, subtree:true});
    });''')
    login(page, 'user1')
    page.get_by_text('Удалить', exact=True).wait_for()
    page.goto(base + '/carts/1/edit')
    page.locator('input[type=number]').fill('5')
    page.context.clear_cookies(name='cart_session')
    with page.expect_response(lambda response: response.request.method == 'POST') as response:
        page.get_by_text('Сохранить корзину').click()
    page.wait_for_url(base + '/login')
    assert response.value.status == 303, response.value.status

    login(page, 'admin')
    page.goto(base + '/carts/1')
    page.get_by_text('Удалить', exact=True).wait_for()
    other = page.context.new_page()
    login(other, 'user2')
    other.close()
    page.get_by_text('Удалить', exact=True).click()
    with page.expect_response(lambda response: response.request.method == 'POST') as response:
        page.get_by_text('Подтвердить').click()
    page.wait_for_url(base + '/access-denied')
    assert response.value.status == 303, response.value.status
    page.get_by_text('К списку корзин').click()
    page.locator('main').get_by_text('Мои корзины').wait_for()
    assert not page.evaluate("sessionStorage.getItem('falseError')")
    assert not errors, errors
    print('Access OK: both Server Actions returned 303', flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel='msedge', headless=True)
    browser_context = browser.new_context()
    page = browser_context.new_page()
    page.set_default_timeout(9000)
    with server('lab1-react', ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1',
                              '--strictPort', '--port', '4282']):
        storage_checks(page)
    env = {**os.environ, **{key: secrets.token_hex(24) for key in
                           ['ADMIN_PASSWORD', 'USER1_PASSWORD','USER2_PASSWORD', 'SESSION_SECRET']}}
    lab = Path('lab3-secure')
    with tempfile.TemporaryDirectory(dir=lab, prefix='.smoke-') as folder:
        project = Path(folder).resolve()
        env.update(CART_DB_PATH=str(project/'shop.sqlite'),COOKIE_SECURE='false')
        shutil.copytree(lab / '.next', project / '.next', ignore=shutil.ignore_patterns('cache', 'trace'))
        with server(lab, ['-r', '../scripts/mock.cjs', 'node_modules/next/dist/bin/next',
                          'start', str(project), '-p', '4324', '-H', '127.0.0.1'], env):
            access_checks(page, env)
    browser.close()
