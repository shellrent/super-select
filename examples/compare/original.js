import { scenarioFromLocation, scenarios } from './scenarios.js'

const root = document.querySelector('[data-frame]')
const { original } = scenarios[scenarioFromLocation()]

// Classic scripts, one after the other: the originals expect a global jQuery.
const load = src => new Promise((resolve, reject) => {
  const script = document.createElement('script')
  script.src = src
  script.onload = resolve
  script.onerror = () => reject(new Error(src))
  document.head.append(script)
})

const available = async () => {
  try {
    const responses = await Promise.all([...original.styles, ...original.scripts].map(url => fetch(url, { method: 'HEAD' })))
    // A missing file can come back as the HTML fallback of the development server.
    return responses.every(response => response.ok && !response.headers.get('content-type')?.includes('text/html'))
  } catch {
    return false
  }
}

if (await available()) {
  for (const href of original.styles) {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    document.head.append(link)
  }
  for (const src of original.scripts) {
    await load(src)
  }
  root.innerHTML = `<form class="frame-fields">${original.markup}</form>`
  original.init?.(window.jQuery)
  // Fields with data attributes (selectpicker, tagsinput) initialize themselves on load;
  // those added now need an explicit call.
  window.jQuery('.selectpicker').selectpicker?.()
  window.jQuery('[data-role="tagsinput"]').tagsinput?.()
} else {
  root.innerHTML = `<div class="frame-missing" role="status">
    <p><strong>Plugin originali non scaricati.</strong></p>
    <p>Eseguire <code>npm run originals</code> nella cartella del progetto: scarica in
    <code>.cache/originals/</code> i plugin originali, jQuery 3.7.1 e Bootstrap 4.6.2. Poi ricaricare la pagina.</p>
  </div>`
}
