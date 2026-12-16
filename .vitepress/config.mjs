// The documentation site (GH-20): VitePress with the repository as its source. The README
// is the home page, the public documents of docs/ are the reference, site/ has the pages
// that exist only on the site. Links to anything that is not a page of the site (tests,
// examples, workflows, internal documents) are rewritten to GitHub, so the same Markdown
// works in both places; every other dead link fails the build.
import { globSync } from 'node:fs'
import { dirname, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, postcssIsolateStyles } from 'vitepress'
import metadata from '../package.json' with { type: 'json' }

const REPOSITORY = 'https://github.com/shellrent/super-select'
// The source files published as pages; everything else in the repository is excluded.
const PAGES = [
  'README.md', 'CHANGELOG.md', 'docs/component-contract.md', 'docs/interaction-contract.md',
  'docs/lifecycle-contract.md', 'docs/style-contract.md', 'docs/distribution-contract.md',
  'docs/migration.md', 'site/demos.md'
]
const root = fileURLToPath(new URL('../', import.meta.url))
const SKIPPED = new Set(['node_modules', '.cache', '.git', 'dist', 'coverage', 'test-results', '.vitepress'])
// Every other Markdown file of the repository (AGENTS.md, internal documents, examples…).
const EXCLUDED = globSync('**/*.md', { cwd: root, exclude: path => SKIPPED.has(posix.basename(path)) })
  .map(path => path.split('\\').join('/'))
  .filter(path => !PAGES.includes(path))

/** The GitHub address of a path of the repository: a folder (ending with /) or a file. */
const onGitHub = path => `${REPOSITORY}/${path.endsWith('/') ? 'tree' : 'blob'}/main/${path}`

/** A relative link of a source file: unchanged if it points to a page, else to GitHub. */
export const rewriteLink = (href, source) => {
  if (!href || /^([a-z][\w+.-]*:|#|\/)/i.test(href)) return href
  const [path, hash = ''] = href.split('#')
  const target = posix.normalize(posix.join(posix.dirname(source), path))
  if (PAGES.includes(target)) return href
  return onGitHub(target) + (hash ? `#${hash}` : '')
}

const linksToGitHub = md => {
  md.core.ruler.push('super-select-links', state => {
    const source = state.env.relativePath
    for (const block of state.tokens) {
      if (block.type === 'html_block') {
        block.content = block.content.replace(/href="([^"]+)"/g, (_, href) => `href="${rewriteLink(href, source)}"`)
      }
      for (const token of block.children ?? []) {
        if (token.type === 'link_open') token.attrSet('href', rewriteLink(token.attrGet('href'), source))
        if (token.type === 'html_inline') {
          token.content = token.content.replace(/href="([^"]+)"/g, (_, href) => `href="${rewriteLink(href, source)}"`)
        }
      }
    }
  })
}

const reference = [
  { text: 'Component', link: '/docs/component-contract' },
  { text: 'Interaction', link: '/docs/interaction-contract' },
  { text: 'Lifecycle', link: '/docs/lifecycle-contract' },
  { text: 'Theme', link: '/docs/style-contract' },
  { text: 'Distribution', link: '/docs/distribution-contract' }
]

export default defineConfig({
  title: 'Super Select',
  description: 'Select dropdowns, remote search, tags and autocomplete in plain JavaScript, without jQuery.',
  lang: 'en-US',
  srcDir: '.',
  srcExclude: EXCLUDED,
  rewrites: { 'README.md': 'index.md', 'site/demos.md': 'demos.md' },
  cleanUrls: true,
  lastUpdated: true,
  outDir: '.vitepress/dist',
  cacheDir: '.cache/vitepress',
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { property: 'og:image', content: 'https://super-select.shellrent.dev/super-select-cover.svg' }]
  ],
  markdown: { config: linksToGitHub },
  vite: {
    // The logo, the cover and the favicon are served from docs/assets.
    publicDir: fileURLToPath(new URL('../docs/assets/', import.meta.url)),
    css: { postcss: { plugins: [postcssIsolateStyles()] }, preprocessorOptions: { scss: { api: 'modern-compiler' } } },
    server: { fs: { allow: [root, dirname(fileURLToPath(import.meta.url))] } }
  },
  themeConfig: {
    logo: { light: '/super-select-logo.svg', dark: '/super-select-logo-dark.svg', alt: 'Super Select' },
    siteTitle: false,
    nav: [
      { text: 'Guide', link: '/' },
      { text: 'Demos', link: '/demos' },
      { text: 'Reference', items: reference },
      { text: 'Migration', link: '/docs/migration' },
      { text: `v${metadata.version}`, items: [
        { text: 'Changelog', link: '/CHANGELOG' },
        { text: 'npm', link: 'https://www.npmjs.com/package/@shellrent/super-select' }
      ] }
    ],
    sidebar: [
      { text: 'Guide', items: [{ text: 'Introduction', link: '/' }, { text: 'Demos', link: '/demos' }, { text: 'Migration guide', link: '/docs/migration' }, { text: 'Changelog', link: '/CHANGELOG' }] },
      { text: 'Reference', items: reference }
    ],
    outline: { level: [2, 3] },
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: REPOSITORY }, { icon: 'npm', link: 'https://www.npmjs.com/package/@shellrent/super-select' }],
    editLink: { pattern: `${REPOSITORY}/edit/main/:path`, text: 'Edit this page on GitHub' },
    footer: { message: 'Released under the MIT License.', copyright: 'Copyright © 2026 Tobia Zanarella' }
  }
})
