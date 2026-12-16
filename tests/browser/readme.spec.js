import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { collectErrors, open } from './support/page.js'

// The usage examples of the README run in the browser against the sources (GH-1): the
// HTML block is initialized as the page load does, the JavaScript and jQuery blocks run
// as modules with the package imports pointing to the sources. Every element with
// data-super-select gets an instance and no error is reported.
const readme = readFileSync(path.resolve('README.md'), 'utf8')
const section = heading => {
  const start = readme.indexOf(`### ${heading}\n`)
  expect(start, `README section "${heading}"`).toBeGreaterThan(-1)
  const end = readme.indexOf('\n#', start + heading.length + 5)
  return readme.slice(start, end)
}
const code = (heading, language) => {
  const match = new RegExp('```' + language + '\\n([\\s\\S]*?)\\n```').exec(section(heading))
  expect(match, `${language} block in "${heading}"`).toBeTruthy()
  return match[1]
}
const toBrowser = source => source
  .replace(/^import '@shellrent\/super-select\/css.*'$/gm, '')
  .replace(/^import \$ from 'jquery'$/m, 'const $ = window.jQuery')
  .replaceAll("'@shellrent/super-select/jquery'", "'/js/jquery.js'")
  .replaceAll("'@shellrent/super-select'", "'/js/index.esm.js'")

// The elements the JavaScript examples look for, as an application page would have them.
const FIXTURE = `
  <select id="country"><option value="it">Italy</option><option value="fr">France</option></select>
  <select id="customer"></select>
  <input id="labels" value="web">
  <input id="city">
  <div id="loaded-later"><select data-super-select><option>One</option></select></div>`

const run = async (page, { body, script = '', jquery = false }) => {
  const errors = collectErrors(page)
  page.on('console', message => message.type() === 'error' && errors.push(message.text()))
  await open(page, {
    head: `<link rel="stylesheet" href="/dist/css/super-select.css">${jquery ? '<script src="/node_modules/jquery/dist/jquery.js"></script>' : ''}`,
    body: `<main id="app">${body}</main><script type="module">${toBrowser(script)}\nwindow.exampleDone = true</script>`
  })
  await page.waitForFunction(() => window.exampleDone)
  const uninitialized = await page.evaluate(async () => {
    const { SuperSelect } = await import('/js/index.esm.js')
    return [...document.querySelectorAll('#app [data-super-select]')]
      .filter(element => !SuperSelect.getInstance(element))
      .map(element => element.outerHTML.slice(0, 80))
  })
  expect(uninitialized).toEqual([])
  return errors
}

test('the HTML examples of the README initialize every mode', async ({ page }) => {
  const errors = await run(page, { body: code('From HTML', 'html'), script: "import '/js/index.esm.js'" })
  expect(await page.locator('#app .super-select').count()).toBe(5)
  expect(errors).toEqual([])
})

test('the JavaScript example of the README runs', async ({ page }) => {
  const errors = await run(page, { body: FIXTURE, script: code('From JavaScript', 'js') })
  expect(await page.evaluate(async () => {
    const { SuperSelect } = await import('/js/index.esm.js')
    return {
      country: document.querySelector('#country').value,
      labels: document.querySelector('#labels').value,
      modes: ['#customer', '#labels', '#city'].map(selector => SuperSelect.getInstance(selector)?.mode),
      disposed: SuperSelect.getInstance('#country'),
      later: Boolean(SuperSelect.getInstance(document.querySelector('#loaded-later select')))
    }
  })).toEqual({ country: 'fr', labels: 'web,seo', modes: ['remote', 'tags', 'autocomplete'], disposed: null, later: true })
  expect(errors).toEqual([])
})

test('the jQuery example of the README runs', async ({ page }) => {
  const errors = await run(page, { body: FIXTURE, script: code('With jQuery', 'js'), jquery: true })
  expect(await page.evaluate(() => [window.jQuery('#country').superSelect('val'), typeof window.jQuery.fn.superSelect])).toEqual(['it', 'function'])
  expect(errors).toEqual([])
})
