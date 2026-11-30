import { scenarioFromLocation, scenarios } from './scenarios.js'

const current = scenarioFromLocation()
const nav = document.querySelector('[data-compare-nav]')
for (const [name, { title }] of Object.entries(scenarios)) {
  const link = document.createElement('a')
  link.href = `?plugin=${encodeURIComponent(name)}`
  link.textContent = title
  if (name === current) link.setAttribute('aria-current', 'page')
  nav.append(link)
}
for (const frame of document.querySelectorAll('[data-compare-frame]')) {
  frame.src = `./${frame.dataset.compareFrame}.html?plugin=${encodeURIComponent(current)}`
}
