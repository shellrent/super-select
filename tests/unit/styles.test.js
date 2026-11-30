import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as sass from 'sass'
import postcss from 'postcss'

const directory = new URL('../../scss/', import.meta.url)
const entries = ['super-select.scss', 'super-select.rtl.scss', 'themes/bootstrap/bootstrap.scss', 'themes/bootstrap/bootstrap.rtl.scss']

describe('standalone styles', () => {
  for (const entry of entries) {
    it(`${entry} compiles only scoped selectors and resolved namespaced variables`, () => {
      const result = sass.compile(fileURLToPath(new URL(entry, directory)), { sourceMap: true })
      const root = postcss.parse(result.css)
      const properties = new Set()
      root.walkAtRules('keyframes', atRule => {
        expect(atRule.params).toMatch(/^super-select-/)
      })
      root.walkRules(rule => {
        // The steps of an animation (0%, 100%) belong to keyframes with a namespaced name.
        if (rule.parent?.type === 'atrule' && rule.parent.name === 'keyframes') return
        expect(rule.selector).toMatch(/super-select/)
        expect(rule.selector).not.toMatch(/\.(?:btn|dropdown|dropdown-menu|form-control|show|disabled|active|selected)(?![\w-])/)
      })
      root.walkDecls(declaration => {
        if (declaration.prop.startsWith('--')) {
          expect(declaration.prop).toMatch(/^--super-select-/)
          properties.add(declaration.prop)
        }
      })
      root.walkDecls(declaration => {
        for (const [, variable, ending] of declaration.value.matchAll(/var\((--[\w-]+)\s*([,)])/g)) {
          expect(variable).toMatch(/^--super-select-/)
          if (ending === ')') {
            expect(properties.has(variable), `Missing default or fallback for ${variable}`).toBe(true)
          }
        }
      })
      expect(result.css).not.toMatch(/--(?:bs|cui)-/)
      expect(result.sourceMap.sources.length).toBeGreaterThan(0)
    })
  }

  it('allows Sass configuration of the defaults', () => {
    const result = sass.compileString('@use "super-select" with ($primary: #125a42, $line-height: 1.25);', {
      loadPaths: [fileURLToPath(directory)]
    })
    expect(result.css).toContain('line-height: 1.25')
  })

  it('gives the RTL entries their direction', () => {
    const ltr = sass.compile(fileURLToPath(new URL(entries[0], directory))).css
    const rtl = sass.compile(fileURLToPath(new URL(entries[1], directory))).css
    expect(ltr).not.toContain('direction: rtl')
    expect(rtl).toContain('direction: rtl')
  })
})
