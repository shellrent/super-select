import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import SuperSelect from '../../js/src/super-select.js'
import { DatasetDefault, PrefetchDefault, TypeaheadDefault } from '../../js/src/autocomplete/options.js'
import { TagsDefault } from '../../js/src/tags/parse.js'
import { getLabels } from '../../js/src/util/labels.js'
import { RemoteDefault } from '../../js/src/util/remote.js'

// The hand-written declarations of types/ follow the code (GH-1): every option of every
// group, every label, every public method and every event the component emits has its
// declaration, and nothing is declared that the code does not have.
const root = new URL('../../', import.meta.url).pathname
const declarations = readFileSync(join(root, 'types/index.d.ts'), 'utf8')

/** The body of a declaration that starts with `head` and ends at its closing brace. */
const block = head => {
  const start = declarations.indexOf(head)
  expect(start, `${head} not found`).toBeGreaterThan(-1)
  const open = declarations.indexOf('{', start)
  let depth = 0
  for (let index = open; index < declarations.length; index++) {
    if (declarations[index] === '{') depth++
    if (declarations[index] === '}' && --depth === 0) return declarations.slice(open + 1, index)
  }
  throw new Error(`${head} is not closed`)
}

/** The members declared at the first level of a block (two spaces of indentation). */
const members = (body, indent = 2) => [...body.matchAll(new RegExp(`^ {${indent}}(?:readonly |static (?:readonly )?)?([A-Za-z]\\w*)\\??[:(<]`, 'gm'))]
  .map(([, name]) => name)

const sorted = values => [...new Set(values)].sort()
const keys = object => sorted(Object.keys(object))

const files = directory => readdirSync(directory).flatMap(name => {
  const path = join(directory, name)
  return statSync(path).isDirectory() ? files(path) : [path]
})

describe('type declarations', () => {
  it('declare every option of the component and of its groups', () => {
    expect(sorted(members(block('export interface SuperSelectOptions')))).toEqual(keys(SuperSelect.Default))
    expect(sorted(members(block('export interface SuperSelectTagsOptions')))).toEqual(keys(TagsDefault))
    expect(sorted(members(block('export interface SuperSelectRemoteOptions')))).toEqual(keys(RemoteDefault))
    expect(sorted(members(block('export interface SuperSelectDataset')))).toEqual(keys(DatasetDefault))
    expect(sorted(members(block('export interface SuperSelectAutocompleteOptions')))).toEqual(keys(TypeaheadDefault))
    expect(sorted(members(block('  prefetch?: string |'), 4))).toEqual(keys(PrefetchDefault))
  })

  it('declare every label', () => {
    expect(sorted(members(block('export interface SuperSelectLabels')))).toEqual(keys(getLabels({ locale: 'en', labels: {} })))
  })

  it('declare every public method and property of an instance', () => {
    const own = new Set()
    for (let prototype = SuperSelect.prototype; prototype && prototype !== Object.prototype; prototype = Object.getPrototypeOf(prototype)) {
      for (const name of Object.getOwnPropertyNames(prototype)) {
        if (name !== 'constructor' && !name.startsWith('_')) own.add(name)
      }
    }
    const statics = Object.getOwnPropertyNames(SuperSelect).filter(name => !['length', 'name', 'prototype'].includes(name) && !name.startsWith('_'))
    const declared = members(block('export class SuperSelect'))
    expect(sorted(declared.filter(name => name !== 'constructor'))).toEqual(sorted([...own, ...statics, ...Object.getOwnPropertyNames(Object.getPrototypeOf(SuperSelect)).filter(name => !['length', 'name', 'prototype'].includes(name) && !name.startsWith('_'))]))
  })

  it('declare every event the component emits, with its payload', () => {
    const emitted = files(join(root, 'js/src'))
      .flatMap(file => [...readFileSync(file, 'utf8').matchAll(/_trigger\(([^,)]+)/g)])
      .flatMap(([, argument]) => [...argument.matchAll(/'(\w+)'/g)].map(([, name]) => name))
    const declared = [...block('export interface SuperSelectEventMap').matchAll(/'(\w+)\.super-select'/g)].map(([, name]) => name)
    expect(sorted(declared)).toEqual(sorted(emitted))
    // The map types the native listeners: addEventListener(SuperSelect.eventName('changed'), …).
    expect(declarations).toMatch(/interface HTMLElementEventMap extends SuperSelectEventMap/)
  })
})
