import { expect, test } from '@playwright/test'

test('the development page loads the sources and initializes every example', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/examples/')
  await expect(page.getByRole('heading', { name: /^Super Select$/, level: 1 })).toBeVisible()
  await expect(page.locator('[data-version]')).toHaveText(/^v\d+\.\d+\.\d+/)
  for (const [example, mode] of [['dropdown', 'dropdown'], ['remote', 'remote'], ['tags', 'tags'], ['autocomplete', 'autocomplete']]) {
    await expect(page.locator(`[data-example="${example}"]`)).toBeVisible()
    await expect(page.locator(`[data-example="${example}"] h2`)).toHaveAttribute('data-mode', mode)
  }
  expect(errors).toEqual([])
})

test('the comparison page explains how to download the originals when they are missing', async ({ page }) => {
  // CI has no .cache/originals/: the page must say so instead of failing.
  await page.route('**/.cache/originals/**', route => route.fulfill({ status: 404, body: '' }))
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/examples/compare/?plugin=select2')
  await expect(page.getByRole('link', { name: 'Ricerca remota (select2 4.0.13)' })).toHaveAttribute('aria-current', 'page')
  const original = page.frameLocator('[data-compare-frame="original"]')
  await expect(original.getByRole('status')).toContainText('npm run originals')
  const superSelect = page.frameLocator('[data-compare-frame="super-select"]')
  await expect(superSelect.locator('[data-modes] dd')).toHaveText(['remote', 'remote'])
  expect(errors).toEqual([])
})
