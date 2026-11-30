// Keyboard navigation of the dropdown, as pure functions over the options in visual
// order: `enabled[i]` tells whether the option at position i can become active. They
// follow bootstrap-select 1.13: the arrows cycle from the last option to the first and
// back, Home/End and PageUp/PageDown stop at the ends.
import { startsWithText } from '../util/search.js'

export const PAGE_SIZE = 10

export const firstEnabled = enabled => enabled.indexOf(true)

export const lastEnabled = enabled => enabled.lastIndexOf(true)

/** The next enabled position after `from` in the direction `step` (1 or -1), cycling. */
export const nextEnabled = (enabled, from, step) => {
  const count = enabled.length
  if (firstEnabled(enabled) === -1) return -1
  if (from < 0 || from >= count) return step > 0 ? firstEnabled(enabled) : lastEnabled(enabled)
  for (let offset = 1; offset <= count; offset++) {
    const position = (((from + (offset * step)) % count) + count) % count
    if (enabled[position]) return position
  }
  return from
}

/** Moves `steps` enabled positions from `from` (negative = up), stopping at the ends. */
export const pageEnabled = (enabled, from, steps) => {
  const step = Math.sign(steps)
  let position = from < 0 ? (step > 0 ? firstEnabled(enabled) : lastEnabled(enabled)) : from
  let moved = from < 0 ? 1 : 0
  for (let index = position + step; index >= 0 && index < enabled.length && moved < Math.abs(steps); index += step) {
    if (enabled[index]) {
      position = index
      moved++
    }
  }
  return position
}

/**
 * The active position after a navigation key, or null when the key does not navigate.
 * `from` is the active position (-1 when none).
 */
export const navigate = (enabled, from, key, pageSize = PAGE_SIZE) => {
  switch (key) {
    case 'ArrowDown':
      return nextEnabled(enabled, from, 1)
    case 'ArrowUp':
      return nextEnabled(enabled, from, -1)
    case 'Home':
      return firstEnabled(enabled)
    case 'End':
      return lastEnabled(enabled)
    case 'PageDown':
      return pageEnabled(enabled, from, pageSize)
    case 'PageUp':
      return pageEnabled(enabled, from, -pageSize)
    default:
      return null
  }
}

/**
 * Type-to-select: the position of the option whose text starts with the typed letters
 * (`history`, reset by the caller after a pause), or -1. A single letter, or the same
 * letter repeated, moves to the next match after `from`, cycling.
 */
export const typeahead = (texts, enabled, history, from) => {
  const query = /^(.)\1*$/u.test(history) ? [...history][0] : history
  const matches = texts.map((text, index) => (enabled[index] && startsWithText(text, query) ? index : -1)).filter(index => index !== -1)
  if (!matches.length) return -1
  if ([...query].length > 1) return matches[0]
  const current = matches.indexOf(from)
  return current === -1 || current === matches.length - 1 ? matches[0] : matches[current + 1]
}

/** Whether a key adds a character to the type-to-select search. */
export const isTypeaheadKey = event => [...event.key].length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
