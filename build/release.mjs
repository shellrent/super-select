// Publishes the archive verified by the CI `build` job to the internal GitLab npm
// registry. Only release tags may publish: the tag must match `v<version>` of the
// package, prereleases go to the `next` dist-tag and stable versions to `latest`,
// and a version that already exists in the registry stops the job with a clear error
// instead of relying on the registry's rejection.
import { execFile } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const SEMVER = /^(?<core>\d+\.\d+\.\d+)(?:-(?<prerelease>[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/

/**
 * Checks a release tag against the package version and chooses the dist-tag.
 * @param {{ tag: string | undefined, version: string }} release
 * @returns {{ version: string, distTag: 'latest' | 'next' }}
 */
export function resolveRelease({ tag, version }) {
  if (!tag) {
    throw new Error('Publishing is only allowed from a release tag (CI_COMMIT_TAG is empty).')
  }

  const match = SEMVER.exec(version)
  if (!match) {
    throw new Error(`package.json version "${version}" is not a valid semantic version.`)
  }

  if (tag !== `v${version}`) {
    throw new Error(`Tag "${tag}" does not match package.json version "${version}": expected "v${version}".`)
  }

  return { version, distTag: match.groups.prerelease ? 'next' : 'latest' }
}

/**
 * Fails when the version is already in the registry.
 * @param {string[]} publishedVersions
 * @param {string} name
 * @param {string} version
 */
export function assertNotPublished(publishedVersions, name, version) {
  if (publishedVersions.includes(version)) {
    throw new Error(`${name}@${version} is already published. Bump the version with "npm version" and push a new tag.`)
  }
}

async function publishedVersions(name) {
  try {
    const { stdout } = await run('npm', ['view', name, 'versions', '--json'])
    const versions = JSON.parse(stdout || '[]')
    return Array.isArray(versions) ? versions : [versions]
  } catch (error) {
    // A package that has never been published answers 404.
    if (/E404|404 Not Found/.test(`${error.stdout}${error.stderr}`)) {
      return []
    }

    throw error
  }
}

async function main() {
  const root = join(fileURLToPath(import.meta.url), '../..')
  const metadata = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  const { version, distTag } = resolveRelease({ tag: process.env.CI_COMMIT_TAG, version: metadata.version })

  const directory = join(root, '.cache/packages')
  const archives = (await readdir(directory)).filter(file => file.endsWith('.tgz'))
  const expected = `${metadata.name.replace(/^@/, '').replace('/', '-')}-${version}.tgz`
  if (archives.length !== 1 || archives[0] !== expected) {
    throw new Error(`Expected exactly the verified archive ${expected} in .cache/packages, found: ${archives.join(', ') || 'none'}.`)
  }

  assertNotPublished(await publishedVersions(metadata.name), metadata.name, version)

  // `--dry-run` runs every check and lets npm report the archive without uploading it.
  const dryRun = process.argv.includes('--dry-run')
  console.log(`${dryRun ? 'Dry run: would publish' : 'Publishing'} ${metadata.name}@${version} with dist-tag "${distTag}".`)
  const { stdout, stderr } = await run('npm', [
    'publish', join(directory, expected), '--tag', distTag, '--ignore-scripts', ...(dryRun ? ['--dry-run'] : [])
  ])
  process.stdout.write(stdout)
  process.stderr.write(stderr)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
