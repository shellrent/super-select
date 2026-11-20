import { describe, expect, it } from 'vitest'
import { assertNotPublished, resolveRelease } from '../../build/release.mjs'

describe('release tag checks', () => {
  it('publishes stable versions with the latest dist-tag', () => {
    expect(resolveRelease({ tag: 'v1.2.3', version: '1.2.3' })).toEqual({ version: '1.2.3', distTag: 'latest' })
  })

  it('publishes prereleases with the next dist-tag', () => {
    expect(resolveRelease({ tag: 'v0.1.0-rc.0', version: '0.1.0-rc.0' })).toEqual({ version: '0.1.0-rc.0', distTag: 'next' })
    expect(resolveRelease({ tag: 'v2.0.0-beta.1', version: '2.0.0-beta.1' }).distTag).toBe('next')
  })

  it('refuses to publish without a tag, as on a branch pipeline', () => {
    expect(() => resolveRelease({ tag: undefined, version: '1.2.3' })).toThrow(/only allowed from a release tag/)
    expect(() => resolveRelease({ tag: '', version: '1.2.3' })).toThrow(/only allowed from a release tag/)
  })

  it('refuses a tag that does not match the package version', () => {
    expect(() => resolveRelease({ tag: 'v1.2.4', version: '1.2.3' })).toThrow('expected "v1.2.3"')
    expect(() => resolveRelease({ tag: '1.2.3', version: '1.2.3' })).toThrow('expected "v1.2.3"')
    expect(() => resolveRelease({ tag: 'v1.2.3-rc.0', version: '1.2.3' })).toThrow('expected "v1.2.3"')
  })

  it('refuses an invalid package version', () => {
    expect(() => resolveRelease({ tag: 'v1.2', version: '1.2' })).toThrow('not a valid semantic version')
  })

  it('stops when the version already exists in the registry', () => {
    expect(() => assertNotPublished(['0.1.0-rc.0', '0.1.0'], '@shellrent-library/super-select', '0.1.0'))
      .toThrow('@shellrent-library/super-select@0.1.0 is already published')
    expect(() => assertNotPublished(['0.1.0-rc.0'], '@shellrent-library/super-select', '0.1.0')).not.toThrow()
    expect(() => assertNotPublished([], '@shellrent-library/super-select', '0.1.0')).not.toThrow()
  })
})
