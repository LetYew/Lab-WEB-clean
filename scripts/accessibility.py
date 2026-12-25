from pathlib import Path

def check_accessibility(page, name):
    page.add_script_tag(path=str(Path('lab1-react/node_modules/axe-core/axe.min.js')))
    violations = page.evaluate('''async () => {
        const report = await axe.run(document, {
            runOnly: {type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
        })
        return report.violations.map(rule => [rule.id,rule.nodes.length,rule.nodes[0].target,rule.nodes[0].failureSummary])
    }''')
    print('axe', name, violations, flush=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def check_navigation(page):
    prompts = []
    def dismiss(dialog):
        prompts.append(dialog.type)
        dialog.dismiss()
    page.on('dialog', dismiss)
    original = page.url
    page.locator('a[href="/carts"]').last.click()
    assert page.url == original and prompts == ['confirm'], (page.url, prompts)
    page.evaluate('history.back()')
    page.wait_for_timeout(600)
    page.remove_listener('dialog', dismiss)
    print('history', prompts, page.url, flush=True)
    assert page.url == original and len(prompts)==2
