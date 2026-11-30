// The mode of an instance follows the element and the options, without a `mode` option
// (decision of 2026-11-20). An option is on when it is `true` or an object, off when it is
// `false`, `null` or missing.
const TEXT_INPUT_TYPES = Object.freeze(['text', 'search', 'email', 'url', 'tel'])

const enabled = value => value === true || (typeof value === 'object' && value !== null)

const fail = message => {
  throw new TypeError(`SUPER-SELECT: ${message}`)
}

/**
 * Returns 'dropdown', 'remote', 'tags' or 'autocomplete' for an element and its options,
 * or throws a TypeError for an element or a combination that is not supported:
 *
 * - <select> (single or multiple): dropdown; with `remote`: remote search;
 * - <input> of a text type or <select multiple> with `tags`: tags, also with
 *   `autocomplete`, which then gives the suggestions of the tags;
 * - <input> of a text type with `autocomplete`: autocomplete.
 *
 * `element` needs only `localName`, `multiple` and `type`, so plain objects work too.
 */
export const resolveMode = (element, { remote, tags, autocomplete } = {}) => {
  const name = element?.localName
  const [hasRemote, hasTags, hasAutocomplete] = [remote, tags, autocomplete].map(enabled)

  if (name === 'select') {
    if (hasTags && !element.multiple) fail('the "tags" option needs an <input> or a <select multiple>.')
    if (hasTags && hasRemote) fail('the "tags" and "remote" options cannot be combined: remote suggestions for tags come from "autocomplete".')
    if (hasTags) return 'tags'
    if (hasAutocomplete) fail('the "autocomplete" option needs an <input> or the "tags" option.')
    return hasRemote ? 'remote' : 'dropdown'
  }

  if (name === 'input') {
    if (!TEXT_INPUT_TYPES.includes(element.type)) fail(`an <input> must have one of the types ${TEXT_INPUT_TYPES.join(', ')}.`)
    if (hasRemote) fail('the "remote" option needs a <select>; an <input> gets remote suggestions from "autocomplete".')
    if (hasTags) return 'tags'
    if (hasAutocomplete) return 'autocomplete'
    return fail('an <input> needs the "tags" or the "autocomplete" option.')
  }

  return fail(`a <select> or an <input> is required, not ${name ? `<${name}>` : String(element)}.`)
}
