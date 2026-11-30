/**
 * --------------------------------------------------------------------------
 * This is a modified version of the Bootstrap's dom/manipulator.js
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

function normalizeData(value) {
  if (value === 'true') {
    return true
  }

  if (value === 'false') {
    return false
  }

  if (value === Number(value).toString()) {
    return Number(value)
  }

  // An empty attribute stays an empty string: Config gives it a meaning from the type of
  // the option (see Config#_mergeConfigObj).
  if (value === 'null') {
    return null
  }

  if (value === '') {
    return value
  }

  if (typeof value !== 'string') {
    return value
  }

  // JSON first: a value such as {"url": "/search/%QUERY"} contains a "%" that
  // decodeURIComponent rejects (#9); the encoded form of Bootstrap stays as a fallback.
  try {
    return JSON.parse(value)
  } catch {
    try {
      return JSON.parse(decodeURIComponent(value))
    } catch {
      return value
    }
  }
}

function normalizeDataKey(key) {
  return key.replace(/[A-Z]/g, chr => `-${chr.toLowerCase()}`)
}

const Manipulator = {
  setDataAttribute(element, key, value) {
    element.setAttribute(`data-super-select-${normalizeDataKey(key)}`, value)
  },

  removeDataAttribute(element, key) {
    element.removeAttribute(`data-super-select-${normalizeDataKey(key)}`)
  },

  getDataAttributes(element) {
    if (!element) {
      return {}
    }

    const attributes = {}
    const superSelectKeys = Object.keys(element.dataset).filter(key => /^superSelect[A-Z]/.test(key) && key !== 'superSelectConfig')

    for (const key of superSelectKeys) {
      let pureKey = key.replace(/^superSelect/, '')
      pureKey = pureKey.charAt(0).toLowerCase() + pureKey.slice(1)
      attributes[pureKey] = normalizeData(element.dataset[key])
    }

    return attributes
  },

  getDataAttribute(element, key) {
    return normalizeData(element.getAttribute(`data-super-select-${normalizeDataKey(key)}`))
  },

  // The JSON object of an attribute such as data-super-select-config. Missing or empty is
  // an empty object; anything else must be a JSON object, or a TypeError says why, so that
  // a mistake in the markup is not silently ignored.
  getJsonAttribute(element, key) {
    const name = `data-super-select-${normalizeDataKey(key)}`
    const value = element.getAttribute(name)
    if (value === null || !value.trim()) {
      return {}
    }

    let parsed
    try {
      parsed = JSON.parse(value)
    } catch (error) {
      throw new TypeError(`The ${name} attribute does not contain valid JSON: ${error.message}`, { cause: error })
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new TypeError(`The ${name} attribute must contain a JSON object.`)
    }

    return parsed
  }
}

export default Manipulator
