import { describe, expect, it } from 'vitest'
import { activePreset, compose, DIAL, initialSelection, PRESET_IDS, PRESETS } from '../de/grammar'
import { decodeSelectionFromHash, encodeSelectionToHash } from './url'

describe('url state', () => {
  it('roundtrips the initial selection', () => {
    const initial = initialSelection()
    const hash = encodeSelectionToHash(initial)
    expect(hash).toBe('#d=0.0.0.0.0.0.0.0.0.0.0.0&t=indefinite')
    const decoded = decodeSelectionFromHash(hash)
    expect(decoded).toEqual(initial)
  })

  it('roundtrips a complex selection with toggles', () => {
    const sel = initialSelection()
    sel.toggles.modal = true
    sel.toggles.tenses = true
    sel.toggles.negation = true
    sel.indices[DIAL.modal] = 1
    sel.indices[DIAL.tense] = 1 // Präteritum (valid with modal)

    const hash = encodeSelectionToHash(sel)
    const decoded = decodeSelectionFromHash(hash)
    expect(decoded).toEqual(sel)
  })

  it('roundtrips all new Person pronoun indices in ich..Sie order', () => {
    for (const [idx, expectedDe, expectedEn] of [
      [3, 'Sie öffnet eine Tür.', 'She opens a door.'],
      [4, 'Es öffnet eine Tür.', 'It opens a door.'],
      [5, 'Wir öffnen eine Tür.', 'We open a door.'],
      [6, 'Ihr öffnet eine Tür.', 'You open a door.'],
      [7, 'Sie öffnen eine Tür.', 'They open a door.'],
      [8, 'Sie öffnen eine Tür.', 'You open a door.'],
    ] as const) {
      const sel = initialSelection()
      sel.toggles.person = true
      sel.indices[DIAL.person] = idx
      const decoded = decodeSelectionFromHash(encodeSelectionToHash(sel))
      expect(decoded).toEqual(sel)
      const variant = compose(decoded!)
      expect(variant.de.map(([t]) => t).join(' ') + variant.end).toBe(expectedDe)
      expect(variant.en).toBe(expectedEn)
    }
  })

  it.each([
    [1, 2, 'Der Mann öffnet sie ihm.', 'The man opens it for him.', 'Мужчина открывает её ему.'],
    [7, 7, 'Der Mann öffnet sie ihm.', 'The man opens them for it.', 'Мужчина открывает их ему.'],
    [8, 8, 'Der Mann öffnet Sie Ihnen.', 'The man opens you for you.', 'Мужчина открывает Вас Вам.'],
  ])('restores accusative %i and dative %i from a shared link', (acc, dat, german, english, russian) => {
    const hash = `#d=0.0.0.0.0.0.0.0.0.0.${acc}.${dat}&t=dative%2CdativePronoun%2CobjectPronoun`
    const decoded = decodeSelectionFromHash(hash)!
    const variant = compose(decoded)
    expect(variant.de.map(([word]) => word).join(' ') + variant.end).toBe(german)
    expect(variant.en).toBe(english)
    expect(variant.ru).toBe(russian)
    expect(encodeSelectionToHash(decoded)).toBe(hash)
  })

  it('roundtrips A1, A2, and B1 presets cleanly', () => {
    for (const id of PRESET_IDS) {
      const sel = initialSelection()
      sel.toggles = { ...sel.toggles, ...PRESETS[id] }
      const decoded = decodeSelectionFromHash(encodeSelectionToHash(sel))
      expect(decoded).toEqual(sel)
      expect(activePreset(decoded!.toggles)).toBe(id)
    }
  })

  it.each([
    [0, 'Der Mann öffnet die Tür.'],
    [1, 'Öffnet der Mann die Tür?'],
    [2, '…, weil der Mann die Tür öffnet.'],
    [3, '…, dass der Mann die Tür öffnet.'],
    [4, '…, wenn der Mann die Tür öffnet.'],
    [5, '…, obwohl der Mann die Tür öffnet.'],
  ] as const)('preserves sentence type %i when opening and sharing a link', (index, expected) => {
    const hash = `#d=0.0.0.0.0.0.0.0.${index}.0.0.0&t=satzart`
    const decoded = decodeSelectionFromHash(hash)!
    const variant = compose(decoded)
    expect(variant.de.map(([word]) => word).join(' ') + variant.end).toBe(expected)
    expect(encodeSelectionToHash(decoded)).toBe(hash)
  })

  it('snaps unavailable tense values when modal is enabled', () => {
    const sel = initialSelection()
    sel.toggles.modal = true
    sel.toggles.tenses = true
    sel.indices[DIAL.tense] = 2 // Perfekt (not available with modal)

    const hash = encodeSelectionToHash(sel)
    const decoded = decodeSelectionFromHash(hash)
    expect(decoded).not.toBeNull()
    expect(decoded!.indices[DIAL.tense]).toBe(0) // snaps to Präsens
  })

  it('resets disabled dial indices to 0', () => {
    // If hash provides a non-zero index for a dial whose toggle is off
    const hash = '#d=0.0.0.0.0.0.3.0.0.0.0.0&t=indefinite' // tense dial index 3, but tenses toggle is off
    const decoded = decodeSelectionFromHash(hash)
    expect(decoded).not.toBeNull()
    expect(decoded!.indices[DIAL.tense]).toBe(0)
  })

  it('returns null for invalid or corrupted hashes', () => {
    expect(decodeSelectionFromHash('')).toBeNull()
    expect(decodeSelectionFromHash('#')).toBeNull()
    expect(decodeSelectionFromHash('#invalid')).toBeNull()
    expect(decodeSelectionFromHash('#d=1.2.3')).toBeNull() // wrong length
    expect(decodeSelectionFromHash('#d=a.b.c.d.e.f.g.h.i.j.k.l')).toBeNull()
  })
})
