import { describe, expect, it } from 'vitest'
import { applySizeModifier, basePlacement, fallbackPlacements, normalizeWindowPadding, popperOptions, sizeModifier } from '../../js/src/dropdown/position.js'

describe('dropdown positioning', () => {
  it('reads windowPadding as one number or up to four sides, like CSS', () => {
    expect(normalizeWindowPadding(0)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 })
    expect(normalizeWindowPadding(8)).toEqual({ top: 8, right: 8, bottom: 8, left: 8 })
    expect(normalizeWindowPadding([66, 0, 0, 0])).toEqual({ top: 66, right: 0, bottom: 0, left: 0 })
    expect(normalizeWindowPadding([10, 20])).toEqual({ top: 10, right: 20, bottom: 10, left: 20 })
  })

  it('starts below the field, aligned to its start or to its end, also in RTL', () => {
    expect(basePlacement({ alignRight: false, rtl: false })).toBe('bottom-start')
    expect(basePlacement({ alignRight: true, rtl: false })).toBe('bottom-end')
    expect(basePlacement({ alignRight: 'auto', rtl: false })).toBe('bottom-start')
    expect(basePlacement({ alignRight: false, rtl: true })).toBe('bottom-end')
    expect(basePlacement({ alignRight: true, rtl: true })).toBe('bottom-start')
  })

  it('tries upward with dropupAuto and the other alignment with dropdownAlignRight: "auto"', () => {
    expect(fallbackPlacements('bottom-start', { dropupAuto: true, alignRight: false })).toEqual(['top-start'])
    expect(fallbackPlacements('bottom-end', { dropupAuto: true, alignRight: true })).toEqual(['top-end'])
    expect(fallbackPlacements('bottom-start', { dropupAuto: true, alignRight: 'auto' })).toEqual(['bottom-end', 'top-start', 'top-end'])
    expect(fallbackPlacements('bottom-start', { dropupAuto: false, alignRight: 'auto' })).toEqual(['bottom-end'])
    expect(fallbackPlacements('bottom-start', { dropupAuto: false, alignRight: false })).toEqual([])
  })

  it('builds the Popper options with the fixed strategy, the window margins and the size of the menu', () => {
    const options = popperOptions({ dropupAuto: false, alignRight: false, windowPadding: [66, 0, 0, 0] })
    const modifier = name => options.modifiers.find(item => item.name === name)
    expect(options.strategy).toBe('fixed')
    expect(options.placement).toBe('bottom-start')
    expect(modifier('flip').enabled).toBe(false)
    expect(modifier('preventOverflow').options.padding).toEqual({ top: 66, right: 0, bottom: 0, left: 0 })
    expect(modifier('superSelectSize')).toBeTruthy()
    expect(modifier('superSelectApplySize')).toBe(applySizeModifier)
    expect(popperOptions().modifiers.find(item => item.name === 'flip').options.fallbackPlacements).toEqual(['top-start'])
  })

  it('writes the room left and the width of the field as custom properties', () => {
    const properties = {}
    const state = {
      modifiersData: { superSelectSize: { height: 120, width: 300 } },
      elements: { popper: { style: { setProperty: (name, value) => { properties[name] = value } } } }
    }
    applySizeModifier.fn({ state })
    expect(properties).toEqual({ '--super-select-menu-available-height': '120px', '--super-select-menu-min-width': '300px' })
    expect(sizeModifier({ top: 0 }).requiresIfExists).toEqual(['offset', 'preventOverflow', 'flip'])
  })
})
