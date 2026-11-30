// Downloads read-only copies of the original plugins that Super Select replaces, at the
// exact versions used today by the Shellrent Manager, into .cache/originals/ (ignored by
// git), together with jQuery and Bootstrap 4, which they need. They are a reference to
// study behaviour, options and markup: they are never imported, bundled, published or
// committed. See AGENTS.md, "Plugin originali".
import { execFile } from 'node:child_process'
import { mkdir, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)

export const originals = [
  { name: 'bootstrap-select', version: '1.13.14' },
  { name: 'select2', version: '4.0.13' },
  { name: 'bootstrap-tagsinput', version: '0.7.1' },
  { name: 'typeahead.js', version: '0.11.1' },
  // Needed only by the comparison page (examples/compare/): bootstrap-select 1.13 runs on
  // jQuery and Bootstrap 4, at the versions of the Manager.
  { name: 'jquery', version: '3.7.1' },
  { name: 'bootstrap', version: '4.6.2' }
]

async function main() {
  const root = join(fileURLToPath(import.meta.url), '../..')
  const directory = join(root, '.cache/originals')
  await mkdir(directory, { recursive: true })

  for (const { name, version } of originals) {
    const destination = join(directory, `${name}@${version}`)
    await rm(destination, { recursive: true, force: true })
    await mkdir(destination, { recursive: true })
    // The public registry is used on purpose: these packages are not in the internal one.
    const { stdout } = await run('npm', [
      'pack', `${name}@${version}`, '--registry', 'https://registry.npmjs.org/',
      '--pack-destination', destination, '--silent'
    ], { cwd: directory })
    const archive = stdout.trim().split('\n').pop()
    // Extract the archive without running any of its scripts.
    await run('tar', ['-xzf', join(destination, archive), '-C', destination, '--strip-components=1'])
    await rm(join(destination, archive))
    console.log(`${name}@${version}: ${(await readdir(destination)).length} entries in ${destination}`)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
