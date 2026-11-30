import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as api from '../../js/index.esm.js'
import umd from '../../js/index.umd.js'
import jQueryUmd from '../../js/index.jquery.umd.js'
import * as adapter from '../../js/jquery.js'
import metadata from '../../package.json' with { type: 'json' }

const EXPORTS = ['SuperSelect', 'VERSION', 'init']
const root = new URL('../../', import.meta.url).pathname
const files = directory => readdirSync(directory).flatMap(name => {
  const path = join(directory, name)
  return statSync(path).isDirectory() ? files(path) : [path]
})

describe('public API', () => {
  it('can be imported without a DOM; instances and init() need one', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
    expect(api.VERSION).toBe(metadata.version)
    expect(api.SuperSelect.VERSION).toBe(metadata.version)
    expect(() => new api.SuperSelect('#field')).toThrow(/Super Select requires a browser DOM/)
    expect(() => api.init()).toThrow(/Super Select requires a browser DOM/)
    expect(typeof adapter.registerJQuery).toBe('function')
    expect(() => adapter.registerJQuery({})).toThrow(TypeError)
  })

  it('derives the identity from NAME', () => {
    const { SuperSelect } = api
    expect([SuperSelect.NAME, SuperSelect.DATA_KEY, SuperSelect.EVENT_KEY, SuperSelect.eventName('show')])
      .toEqual(['super-select', 'super-select', '.super-select', 'show.super-select'])
    expect(Object.keys(SuperSelect.DefaultType).sort()).toEqual(Object.keys(SuperSelect.Default).sort())
  })

  it('exports the same API from ESM and from the UMD containers, named exports only', () => {
    expect(Object.keys(api).sort()).toEqual(EXPORTS)
    expect(Object.keys(umd).sort()).toEqual(EXPORTS)
    expect(Object.keys(jQueryUmd).sort()).toEqual([...EXPORTS, 'registerJQuery'].sort())
    expect(Object.keys(adapter)).toEqual(['registerJQuery'])
    for (const name of EXPORTS) {
      expect(umd[name]).toBe(api[name])
      expect(jQueryUmd[name]).toBe(api[name])
    }
  })

  it('declares every option and export in the TypeScript declarations', () => {
    const declaration = readFileSync(new URL('../../types/index.d.ts', import.meta.url), 'utf8')
    const options = declaration.match(/export interface SuperSelectOptions \{([\s\S]*?)^\}/m)[1]
    expect([...options.matchAll(/^ {2}(\w+)\?:/gm)].map(match => match[1]).sort()).toEqual(Object.keys(api.SuperSelect.Default).sort())
    for (const name of EXPORTS) {
      expect(declaration).toMatch(new RegExp(`export (?:declare const|class|function) ${name}\\b`))
    }
  })

  it('keeps the core free of jQuery: only the optional adapter knows about it', () => {
    const core = [...files(join(root, 'js/src')), join(root, 'js/index.esm.js'), join(root, 'js/index.umd.js')]
    expect(core.filter(file => /jquery/i.test(readFileSync(file, 'utf8'))).map(file => file.slice(root.length))).toEqual([])
  })
})
