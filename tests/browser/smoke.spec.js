import { expect, test } from '@playwright/test'

test('the development page loads the sources without browser errors', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/examples/')
  await expect(page.getByRole('heading', { name: 'Super Select', level: 1 })).toBeVisible()
  await expect(page.locator('[data-version]')).toHaveText(/^v\d+\.\d+\.\d+/)
  for (const example of ['dropdown', 'remote', 'tags', 'autocomplete']) {
    await expect(page.locator(`[data-example="${example}"]`)).toBeVisible()
  }
  expect(errors).toEqual([])
})
