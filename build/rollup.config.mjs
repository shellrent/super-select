import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { nodeResolve } from '@rollup/plugin-node-resolve'
import terser from '@rollup/plugin-terser'
import banner from './banner.mjs'

const path = relative => fileURLToPath(new URL(relative, import.meta.url))
const metadataPath = path('../package.json')
const metadata = JSON.parse(readFileSync(metadataPath, 'utf8'))
const version = () => ({
  name: 'package-version',
  load(id) { if (id === metadataPath) return `export default ${JSON.stringify({ version: metadata.version })}` }
})
const outputOptions = minify => ({
  sourcemap: true,
  banner: banner(),
  plugins: minify ? [terser({ format: { comments: /^!/ } })] : []
})

// ESM and CommonJS modules. Popper stays external, as a peer dependency; the jQuery
// adapter is a separate entry that shares its chunks with the core.
const modules = ['es', 'cjs'].flatMap(format => [false, true].map(minify => ({
  input: { 'super-select': path('../js/index.esm.js'), 'super-select.jquery': path('../js/jquery.js') },
  external: ['@popperjs/core'],
  plugins: [version()],
  output: {
    dir: path('../dist/js'), format,
    entryFileNames: `[name]${format === 'es' ? '.esm' : ''}${minify ? '.min' : ''}.${format === 'es' ? 'mjs' : 'cjs'}`,
    chunkFileNames: `chunks/[name]-[hash].${format === 'es' ? 'mjs' : 'cjs'}`,
    ...outputOptions(minify)
  }
})))

// UMD builds for pages that load plain scripts: `super-select.js` needs the global
// `Popper`, the `.bundle` variants include it; the jQuery bundle adds the adapter and
// exposes `window.superSelectJQuery`. Popper is used from the dropdown task (#2) on.
const umd = [
  { filename: 'super-select', bundle: false },
  { filename: 'super-select.bundle', bundle: true },
  { filename: 'super-select.jquery.bundle', bundle: true, jquery: true }
].map(({ filename, bundle, jquery }) => ({
  input: path(`../js/index.${jquery ? 'jquery.umd' : 'umd'}.js`),
  external: bundle ? [] : ['@popperjs/core'],
  plugins: [version(), ...(bundle ? [nodeResolve()] : [])],
  output: [false, true].map(minify => ({
    file: path(`../dist/js/${filename}${minify ? '.min' : ''}.js`),
    format: 'umd', name: jquery ? 'superSelectJQuery' : 'superSelect', exports: 'default',
    globals: { '@popperjs/core': 'Popper' },
    ...outputOptions(minify)
  }))
}))

export default [...modules, ...umd]
