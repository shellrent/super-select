import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
        // A token whose value refers to itself is a cycle: invalid for the browser.
        if (declaration.prop.startsWith('--')) {
          expect(declaration.value, `${declaration.prop} refers to itself`).not.toContain(`var(${declaration.prop},`)
          expect(declaration.value).not.toContain(`var(${declaration.prop})`)
        }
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

  it('configures the theme through the pkg: importer of Sass, as an application does', () => {
    // A package directory with a link to this repository, as node_modules would have it.
    const project = mkdtempSync(join(tmpdir(), 'super-select-sass-'))
    try {
      mkdirSync(join(project, 'node_modules', '@shellrent-library'), { recursive: true })
      symlinkSync(fileURLToPath(new URL('../../', import.meta.url)), join(project, 'node_modules', '@shellrent-library', 'super-select'), 'dir')
      const result = sass.compileString('@use "pkg:@shellrent-library/super-select" with ($primary: #125a42, $dropdown-option-padding-x: 2rem);', {
        importers: [new sass.NodePackageImporter(project)]
      })
      expect(result.css).toContain('#125a42')
      expect(result.css).toContain('--super-select-option-padding-x: 2rem')
    } finally {
      rmSync(project, { recursive: true, force: true })
    }
  })

  const css = sass.compile(fileURLToPath(new URL(entries[0], directory))).css

  it('embeds the SVG icons encoded, painted with masks', () => {
    const icons = [...css.matchAll(/--super-select-(caret|tick|close)-icon: (url\([^;]+\))/g)]
    expect(icons.map(([, name]) => name).sort()).toEqual(['caret', 'close', 'tick'])
    for (const [, , url] of icons) {
      expect(url).toMatch(/^url\("data:image\/svg\+xml,/)
      expect(url).not.toMatch(/[<>#]/)
    }
    expect(css).toMatch(/mask: var\(--super-select-caret-icon\)/)
  })

  it('turns motion off with prefers-reduced-motion and keeps the states with forced colors', () => {
    const root = postcss.parse(css)
    const media = name => root.nodes.filter(node => node.type === 'atrule' && node.name === 'media' && node.params.includes(name))
    expect(media('prefers-reduced-motion: reduce').length).toBeGreaterThan(0)
    const forced = media('forced-colors: active').map(node => node.toString()).join('\n')
    for (const selector of ['.super-select-option.super-select-active', '.super-select-option.super-select-selected', '.super-select-option.super-select-disabled', '.super-select-toggle:focus-visible', 'span.super-select-tick']) {
      expect(forced).toContain(selector)
    }
    expect(media('pointer: coarse').map(node => node.toString()).join('')).toContain('min-height: var(--super-select-touch-target-size)')
  })

  it('documents every token of the theme in the style contract', () => {
    const contract = readFileSync(new URL('../../docs/style-contract.md', import.meta.url), 'utf8')
    const declared = new Set([...css.matchAll(/(--super-select-[\w-]+):/g)].map(([, name]) => name))
    const used = new Set([...css.matchAll(/var\((--super-select-[\w-]+)/g)].map(([, name]) => name))
    const missing = [...new Set([...declared, ...used])].filter(name => !contract.includes(`\`${name}\``))
    expect(missing).toEqual([])
  })
})
