import '../scss/super-select.scss'
import './style.css'
import { VERSION } from '../js/index.esm.js'

document.querySelector('[data-version]').textContent = `v${VERSION}`
