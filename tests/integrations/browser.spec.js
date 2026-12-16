import { expect, test } from '@playwright/test'

// Every integration example, built for production against the installed archive (GH-1),
// chooses an option and adds a tag through the interface, sends both values with the
// form and restores them on reset. Alpine and Next.js also unmount and mount the form
// again: the instances are disposed and the DOM is left as the framework rendered it.
const host = (page, id) => page.locator(`.super-select:has(#${id})`)

for (const [name, path] of [
  ['JavaScript (UMD)', '/umd/vanilla.html'],
  ['vendor.js (concatenated UMD with jQuery)', '/umd/vendor.html'],
  ['Vite', '/vite/examples/vite/index.html'],
  ['jQuery', '/vite/examples/jquery.html'],
  ['Alpine', '/vite/examples/alpine.html'],
  ['Next.js', '/next']
]) {
  test(`${name}: choice, tags, form data and reset`, async ({ page }) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => message.type() === 'error' && errors.push(message.text()))
    await page.goto(path)
    const formData = () => page.locator('#order').evaluate(form => [...new FormData(form)])

    await expect(host(page, 'country').locator('.super-select-toggle')).toHaveText(/Italy/)
    await expect(host(page, 'labels').locator('.super-select-tag')).toHaveCount(2)
    await host(page, 'country').locator('.super-select-toggle').click()
    await page.getByRole('option', { name: 'France' }).click()
    await expect(page.locator('#value')).toHaveText('fr')
    const tags = host(page, 'labels').locator('.super-select-tags-input')
    await tags.fill('seo')
    await tags.press('Enter')
    await expect(host(page, 'labels').locator('.super-select-tag')).toHaveCount(3)
    expect(await formData()).toEqual([['country', 'fr'], ['labels', 'web,mail,seo']])

    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(host(page, 'country').locator('.super-select-toggle')).toHaveText(/Italy/)
    await expect(host(page, 'labels').locator('.super-select-tag')).toHaveCount(2)
    expect(await formData()).toEqual([['country', 'it'], ['labels', 'web,mail']])

    if (path.startsWith('/umd/vendor')) {
      expect(await page.evaluate(() => ({
        plugin: typeof window.jQuery.fn.superSelect,
        popper: typeof window.Popper?.createPopper,
        module: window.module.id,
        same: window.jQuery.fn.superSelect.Constructor === window.superSelectJQuery.SuperSelect
      }))).toEqual({ plugin: 'function', popper: 'function', module: 'legacy', same: true })
    }

    if (['Alpine', 'Next.js'].includes(name)) {
      await page.evaluate(() => {
        window.oldSelect = document.querySelector('#country')
      })
      await page.getByRole('button', { name: 'Show/hide form' }).click()
      await expect(page.locator('#order')).toHaveCount(0)
      expect(await page.evaluate(() => ({
        instance: window.oldSelect.closest('.super-select') === null,
        menus: document.querySelectorAll('.super-select-menu').length
      }))).toEqual({ instance: true, menus: 0 })
      await page.getByRole('button', { name: 'Show/hide form' }).click()
      await expect(host(page, 'country').locator('.super-select-toggle')).toHaveText(/Italy/)
      await expect(page.locator('.super-select:has(#country)')).toHaveCount(1)
      await host(page, 'country').locator('.super-select-toggle').click()
      await page.getByRole('option', { name: 'Germany' }).click()
      expect(await formData()).toEqual([['country', 'de'], ['labels', 'web,mail']])
    }
    expect(errors).toEqual([])
  })
}
