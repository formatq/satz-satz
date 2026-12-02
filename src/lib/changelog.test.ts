import { describe, expect, it } from 'vitest'
import { version as pkgVersion } from '../../package.json'
import { CHANGELOG } from './changelog'

describe('changelog', () => {
  it('starts with the current app version', () => {
    expect(CHANGELOG.length).toBeGreaterThan(0)
    expect(CHANGELOG[0].version).toBe(pkgVersion)
  })

  it('provides non-empty EN and RU entries for every release', () => {
    const seen = new Set<string>()
    for (const release of CHANGELOG) {
      expect(release.version).toMatch(/^\d+\.\d+\.\d+$/)
      expect(seen.has(release.version)).toBe(false)
      seen.add(release.version)
      expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(release.items.en.length).toBeGreaterThan(0)
      expect(release.items.ru.length).toBeGreaterThan(0)
    }
  })
})
