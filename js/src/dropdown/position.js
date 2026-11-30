// Popper configuration of the dropdown menu. The menu is positioned with the `fixed`
// strategy, and shown in the top layer when the browser supports the Popover API, so that
// it is not cut by modals, tables or containers with `overflow` (#2).
import { detectOverflow } from '@popperjs/core'

const OFFSET = 2

/** `windowPadding` as Popper padding: a number for every side or [top, right, bottom, left]. */
export const normalizeWindowPadding = value => {
  const sides = Array.isArray(value) ? value : [value, value, value, value]
  const [top = 0, right = top, bottom = top, left = right] = sides.map(side => Number(side) || 0)
  return { top, right, bottom, left }
}

/** The starting placement: below the field, aligned to its start or to its end. */
export const basePlacement = ({ alignRight, rtl }) => {
  const end = alignRight === true
  return `bottom-${end !== rtl ? 'end' : 'start'}`
}

/**
 * Measures, after flip and preventOverflow, the height left between the menu and the edge
 * of the window (minus `windowPadding`), and the width of the field, for the CSS of the
 * menu: `--super-select-menu-available-height` and `--super-select-menu-min-width`.
 */
export const sizeModifier = padding => ({
  name: 'superSelectSize',
  enabled: true,
  phase: 'main',
  requiresIfExists: ['offset', 'preventOverflow', 'flip'],
  fn({ state, name }) {
    // preventOverflow works only along the field (altAxis: false), so the vertical
    // overflow is the room missing below, or above for a menu that opens upward.
    const overflow = detectOverflow(state, { padding })
    const side = state.placement.startsWith('top') ? 'top' : 'bottom'
    state.modifiersData[name] = {
      height: Math.max(0, state.rects.popper.height - overflow[side]),
      width: state.rects.reference.width
    }
  }
})

export const applySizeModifier = {
  name: 'superSelectApplySize',
  enabled: true,
  phase: 'write',
  requires: ['superSelectSize'],
  fn({ state }) {
    const { height, width } = state.modifiersData.superSelectSize
    state.elements.popper.style.setProperty('--super-select-menu-available-height', `${height}px`)
    state.elements.popper.style.setProperty('--super-select-menu-min-width', `${width}px`)
  }
}

// The placements tried when the first one has no room: upward with `dropupAuto`, the
// other alignment with `alignRight: 'auto'`.
export const fallbackPlacements = (placement, { dropupAuto, alignRight }) => {
  const [, alignment] = placement.split('-')
  const other = alignment === 'start' ? 'end' : 'start'
  const auto = alignRight === 'auto'
  return [
    ...(auto ? [`bottom-${other}`] : []),
    ...(dropupAuto ? [`top-${alignment}`] : []),
    ...(dropupAuto && auto ? [`top-${other}`] : [])
  ]
}

/**
 * The Popper options for the menu.
 * - `dropupAuto`: opens upward when there is more room above (flip).
 * - `alignRight`: true aligns the menu to the end of the field, 'auto' to the side with room.
 * - `windowPadding`: margins of the window that the menu must not cover (fixed navbars).
 */
export const popperOptions = ({ dropupAuto = true, alignRight = false, windowPadding = 0, rtl = false } = {}) => {
  const padding = normalizeWindowPadding(windowPadding)
  const placement = basePlacement({ alignRight, rtl })
  const fallbacks = fallbackPlacements(placement, { dropupAuto, alignRight })
  return {
    strategy: 'fixed',
    placement,
    modifiers: [
      { name: 'offset', options: { offset: [0, OFFSET] } },
      { name: 'flip', enabled: fallbacks.length > 0, options: { padding, fallbackPlacements: fallbacks } },
      { name: 'preventOverflow', options: { padding, altAxis: false } },
      sizeModifier(padding),
      applySizeModifier
    ]
  }
}
