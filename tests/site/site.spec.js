import { expect, test } from '@playwright/test'

// The documentation site built from the repository (GH-20): every page opens without
// errors and its links resolve, the demos work with the simulated remote routes, follow
// the light and dark mode of the site and leave nothing behind when the page is left.
const PAGES = ['/', '/demos', '/docs/component-contract', '/docs/interaction-contract', '/docs/lifecycle-contract',
  '/docs/style-contract', '/docs/distribution-contract', '/docs/migration', '/CHANGELOG']

const watchErrors = page => {
  const errors = []
  page.on('pageerror', error => errors.push(`${page.url()}: ${error.message}`))
  // Only the errors of the site: Firefox also reports the cookies refused to the badges of GitHub.
  page.on('console', message => message.type() === 'error' && !/^https?:\/\/(?!127\.0\.0\.1)/.test(message.location().url) && errors.push(message.text()))
  return errors
}
const host = (page, id) => page.locator(`.super-select:has(#${id})`)

test('every page opens without errors and its links to the site resolve', async ({ page, request }) => {
  // Nine pages and every link of them: longer than the default timeout in Firefox.
  test.setTimeout(120_000)
  const errors = watchErrors(page)
  const links = new Set()
  for (const path of PAGES) {
    const response = await page.goto(path)
    expect(response.status(), path).toBe(200)
    // VitePress prefetches the pages linked from this one: leaving before they arrive
    // makes Firefox abort them and report it as an error of the page.
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1'), path).toHaveCount(1)
    for (const href of await page.locator('a[href^="/"]').evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')))) {
      links.add(href.split('#')[0])
    }
  }
  for (const link of links) {
    expect((await request.get(link)).status(), link).toBe(200)
  }
  // The Markdown links to tests, examples and internal documents point to GitHub.
  await page.goto('/docs/interaction-contract')
  expect(await page.locator('a[href*="/tests/"]').evaluateAll(anchors => anchors.every(anchor => anchor.href.startsWith('https://github.com/shellrent/super-select/blob/main/tests/')))).toBe(true)
  expect(errors).toEqual([])
})

test('the home page shows the cover instead of the README logo', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('img.site-cover')).toBeVisible()
  await expect(page.locator('.readme-logo')).toBeHidden()
})

test('the demos create every mode, answer the remote requests and send their values', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/demos')
  await expect(page.locator('.demos .super-select')).toHaveCount(8)

  await host(page, 'demo-country').locator('.super-select-toggle').click()
  await page.getByRole('option', { name: /France/ }).click()
  await expect(page.locator('output[for="demo-country"]')).toHaveText('fr')

  await host(page, 'demo-city').locator('.super-select-toggle').click()
  await page.keyboard.type('mil')
  await page.getByRole('option', { name: 'Milano' }).click()
  await expect(page.locator('output[for="demo-city"]')).toHaveText('19')

  // Type in a field in view, as a user does (WebKit does not scroll to a filled field).
  const regions = host(page, 'demo-tag-suggestions').locator('.super-select-tags-input')
  await regions.scrollIntoViewIfNeeded()
  await regions.fill('tos')
  await page.getByRole('option', { name: 'Toscana' }).click()
  await expect(host(page, 'demo-tag-suggestions').locator('.super-select-tag')).toHaveText(['Toscana'])

  await page.locator('#demo-local').scrollIntoViewIfNeeded()
  await page.locator('#demo-local').fill('Bo')
  await expect(page.getByRole('option', { name: 'Bologna' })).toBeVisible()
  await page.locator('#demo-typeahead').scrollIntoViewIfNeeded()
  await page.locator('#demo-typeahead').fill('Tor')
  await expect(page.getByRole('option', { name: /Torino/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('the demos follow the dark mode and are disposed when the page is left', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/demos')
  await expect(page.locator('.demos .super-select')).toHaveCount(8)
  await expect(page.locator('html')).toHaveAttribute('data-super-select-theme', 'light')
  await page.locator('.VPNavBarAppearance .VPSwitchAppearance').click()
  await expect(page.locator('html')).toHaveAttribute('data-super-select-theme', 'dark')

  await host(page, 'demo-services').locator('.super-select-toggle').click()
  await page.locator('.VPNavBar').getByRole('link', { name: 'Migration' }).click()
  await expect(page).toHaveURL(/\/docs\/migration$/)
  expect(await page.evaluate(() => ({
    instances: document.querySelectorAll('.super-select').length,
    menus: document.querySelectorAll('.super-select-menu').length,
    fetch: window.fetch.toString().includes('[native code]')
  }))).toEqual({ instances: 0, menus: 0, fetch: true })
  expect(errors).toEqual([])
})
