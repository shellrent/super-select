import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// The built files (#1): run after `npm run build`, as `test:browser` does.
const dist = path.resolve('dist/js')
const { version } = JSON.parse(readFileSync(path.resolve('package.json'), 'utf8'))
const MARKUP = '<select id="field" data-super-select></select><input id="tags" data-super-select data-super-select-tags="true">'

test('the core bundles and their chunks contain no jQuery code', () => {
  const core = [...readdirSync(dist), ...readdirSync(path.join(dist, 'chunks')).map(name => `chunks/${name}`)]
    .filter(name => /\.(?:m?js|cjs)$/.test(name) && !name.includes('super-select.jquery.'))
  expect(core.length).toBeGreaterThan(10)
  expect(core.filter(name => /jquery/i.test(readFileSync(path.join(dist, name), 'utf8')))).toEqual([])
})

test('Popper is external in the modules and in super-select.js, included in the .bundle files', () => {
  const read = name => readFileSync(path.join(dist, name), 'utf8')
  expect(read('super-select.esm.mjs') + read('super-select.cjs')).toMatch(/@popperjs\/core/)
  expect(read('super-select.js')).toMatch(/global\.Popper|\.Popper\b/)
  for (const name of ['super-select.bundle.js', 'super-select.jquery.bundle.js']) {
    expect(read(name)).toMatch(/function popperGenerator/)
    expect(read(name)).not.toMatch(/require\(['"]@popperjs\/core['"]\)/)
  }
})

test('the CommonJS modules load in Node without a DOM', () => {
  const require = createRequire(path.resolve('package.json'))
  const api = require(path.join(dist, 'super-select.cjs'))
  const adapter = require(path.join(dist, 'super-select.jquery.cjs'))
  expect(Object.keys(api).sort()).toEqual(['SuperSelect', 'VERSION', 'init'])
  expect(api.VERSION).toBe(version)
  expect(Object.keys(adapter)).toEqual(['registerJQuery'])
})

for (const [file, global, popper] of [
  ['super-select.js', 'superSelect', true],
  ['super-select.min.js', 'superSelect', true],
  ['super-select.bundle.min.js', 'superSelect', false],
  ['super-select.jquery.bundle.min.js', 'superSelectJQuery', false]
]) {
  test(`${file} exposes window.${global} and initializes the markup`, async ({ page }) => {
    const errors = collectErrors(page)
    // The plain UMD build expects Popper as a global, which the bundles include.
    const head = `${popper ? '<script src="/node_modules/@popperjs/core/dist/umd/popper.min.js"></script>' : ''}<script src="/dist/js/${file}"></script>`
    await open(page, { head, body: MARKUP })
    expect(await page.evaluate(name => {
      const api = window[name]
      return {
        keys: Object.keys(api).sort(),
        version: api.VERSION,
        modes: ['#field', '#tags'].map(selector => api.SuperSelect.getInstance(selector)?.mode)
      }
    }, global)).toEqual({
      keys: global === 'superSelect' ? ['SuperSelect', 'VERSION', 'init'] : ['SuperSelect', 'VERSION', 'init', 'registerJQuery'],
      version,
      modes: ['dropdown', 'tags']
    })
    expect(errors).toEqual([])
  })
}
