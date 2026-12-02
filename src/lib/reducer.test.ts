import { describe, expect, it, vi } from 'vitest'
import { activePreset, DIAL, DIALS } from '../de/grammar'
import { makeInitialState, reduce, type AppState, type Action } from './reducer'

function run(...actions: Action[]): AppState {
  return actions.reduce(reduce, makeInitialState())
}

const tensesOn: Action = { type: 'toggle', key: 'tenses' }

describe('reducer', () => {
  it('starts simple: one history entry, indefinite article, no highlights', () => {
    const state = makeInitialState()
    expect(state.history).toHaveLength(1)
    expect(state.history[0].de).toBe('Der Mann öffnet eine Tür.')
    expect(state.changed.every((flag) => !flag)).toBe(true)
  })

  it('spin updates the index, generation, diff flags and history', () => {
    const state = run(tensesOn, { type: 'spin', dial: DIAL.tense, direction: 1 })
    expect(state.selection.indices[DIAL.tense]).toBe(1)
    expect(state.generation).toBe(1)
    expect(state.history).toHaveLength(2)
    expect(state.changed.some((flag) => flag)).toBe(true)
    expect(state.active).toBe(DIAL.tense)
  })

  it('spin clamps at the edges instead of wrapping', () => {
    const atStart = run(tensesOn, { type: 'spin', dial: DIAL.tense, direction: -1 })
    expect(atStart.selection.indices[DIAL.tense]).toBe(0)
    const atEnd = run(
      tensesOn,
      ...Array.from({ length: 6 }, () => ({ type: 'spin', dial: DIAL.tense, direction: 1 }) as Action),
    )
    expect(atEnd.selection.indices[DIAL.tense]).toBe(3)
  })

  it('select jumps straight to a value and activates the dial', () => {
    const state = run({ type: 'select', dial: DIAL.subject, index: 3 })
    expect(state.selection.indices[DIAL.subject]).toBe(3)
    expect(state.active).toBe(DIAL.subject)
    expect(state.history[0].de).toBe('Die Kinder öffnen eine Tür.')
  })

  it('drops consecutive duplicate history entries', () => {
    const state = run(
      tensesOn,
      { type: 'spin', dial: DIAL.tense, direction: 1 },
      { type: 'spin', dial: DIAL.tense, direction: -1 },
    )
    expect(state.history).toHaveLength(3)
    expect(state.history[0].de).toBe(state.history[2].de)
  })

  it('assigns strictly increasing history IDs and caps history at 50 entries', () => {
    let state = makeInitialState()
    for (let step = 0; step < 55; step++) {
      state = reduce(state, { type: 'select', dial: DIAL.subject, index: (step % 3) + 1 })
    }
    expect(state.history).toHaveLength(50)
    const ids = state.history.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(50)
    expect(ids[0]).toBe(55)
    expect(ids[49]).toBe(6)
  })

  it('toggling a feature that changes the sentence pushes history with highlights', () => {
    const state = run({ type: 'toggle', key: 'objectPronoun' })
    expect(state.history[0].de).toBe('Der Mann öffnet ihn.')
    expect(state.changed.some((flag) => flag)).toBe(true)
    expect(state.generation).toBe(1)
  })

  it('records a history entry when switching between sie (they) and formal Sie changes translation', () => {
    const state = run(
      { type: 'toggle', key: 'person' },
      { type: 'select', dial: DIAL.person, index: 7 },
      { type: 'select', dial: DIAL.person, index: 8 },
    )
    expect(state.history[0]).toMatchObject({
      de: 'Sie öffnen eine Tür.',
      en: 'You open a door.',
      ru: 'Вы открываете дверь.',
    })
    expect(state.history[1]).toMatchObject({
      de: 'Sie öffnen eine Tür.',
      en: 'They open a door.',
      ru: 'Они открывают дверь.',
    })
  })

  it('the dative pronoun swaps the recipient dial and resets with the dative dimension', () => {
    const state = run(
      { type: 'toggle', key: 'dative' },
      { type: 'toggle', key: 'dativePronoun' },
      { type: 'select', dial: DIAL.datPronoun, index: 4 },
    )
    expect(state.history[0].de).toBe('Der Mann öffnet uns eine Tür.')
    const off = reduce(state, { type: 'toggle', key: 'dative' })
    expect(off.selection.toggles.dativePronoun).toBe(false)
    expect(off.selection.indices[DIAL.datPronoun]).toBe(0)
    expect(off.history[0].de).toBe('Der Mann öffnet eine Tür.')
  })

  it('toggling a dimension on does not change the sentence or history', () => {
    // The tense dial appears pinned at Präsens — same sentence.
    const state = run(tensesOn)
    expect(state.selection.toggles.tenses).toBe(true)
    expect(state.generation).toBe(0)
    expect(state.history).toHaveLength(1)
  })

  it('switching the indefinite article off restores the definite forms', () => {
    const state = run({ type: 'toggle', key: 'indefinite' })
    expect(state.history[0].de).toBe('Der Mann öffnet die Tür.')
  })

  it('turning a dimension off pins it back to the default value', () => {
    const state = run(
      tensesOn,
      { type: 'toggle', key: 'voice' },
      { type: 'select', dial: DIAL.tense, index: 2 },
      { type: 'select', dial: DIAL.voice, index: 1 },
      { type: 'toggle', key: 'tenses' },
      { type: 'toggle', key: 'voice' },
    )
    expect(state.selection.indices[DIAL.tense]).toBe(0)
    expect(state.selection.indices[DIAL.voice]).toBe(0)
    expect(state.history[0].de).toBe('Der Mann öffnet eine Tür.')
  })

  it('enabling Person swaps the driving dial and moves the active marker', () => {
    const state = run(
      { type: 'activate', dial: DIAL.subject },
      { type: 'toggle', key: 'person' },
      { type: 'select', dial: DIAL.person, index: 5 },
    )
    expect(state.active).toBe(DIAL.person)
    expect(state.history[0].de).toBe('Wir öffnen eine Tür.')
    // Subject dial is locked while Person drives.
    const blocked = reduce(state, { type: 'select', dial: DIAL.subject, index: 1 })
    expect(blocked.history[0].de).toBe('Wir öffnen eine Tür.')
    const off = reduce(state, { type: 'toggle', key: 'person' })
    expect(off.selection.indices[DIAL.person]).toBe(0)
    expect(off.history[0].de).toBe('Der Mann öffnet eine Tür.')
  })

  it('enabling a modal snaps the tense out of Perfekt and blocks it', () => {
    const state = run(
      tensesOn,
      { type: 'select', dial: DIAL.tense, index: 2 }, // Perfekt
      { type: 'toggle', key: 'modal' },
    )
    expect(state.selection.indices[DIAL.tense]).toBe(0)
    expect(state.history[0].de).toBe('Der Mann kann eine Tür öffnen.')
    // Perfekt/Futur stay unreachable while the modal is on.
    const blocked = reduce(state, { type: 'select', dial: DIAL.tense, index: 3 })
    expect(blocked.selection.indices[DIAL.tense]).toBe(0)
    const spun = reduce(state, { type: 'spin', dial: DIAL.tense, direction: 1 })
    expect(spun.selection.indices[DIAL.tense]).toBe(1)
    const clamped = reduce(spun, { type: 'spin', dial: DIAL.tense, direction: 1 })
    expect(clamped.selection.indices[DIAL.tense]).toBe(1)
  })

  it('enabling Satzart and picking Frage rewrites the sentence with a question mark', () => {
    const state = run(
      { type: 'toggle', key: 'satzart' },
      { type: 'select', dial: DIAL.satzart, index: 1 },
    )
    expect(state.history[0].de).toBe('Öffnet der Mann eine Tür?')
    const off = reduce(state, { type: 'toggle', key: 'satzart' })
    expect(off.selection.indices[DIAL.satzart]).toBe(0)
    expect(off.history[0].de).toBe('Der Mann öffnet eine Tür.')
  })

  it('ignores spin and select on a disabled dial', () => {
    // The adjective dial is disabled by default (toggle off).
    const state = run(
      { type: 'spin', dial: DIAL.adjective, direction: 1 },
      { type: 'select', dial: DIAL.adjective, index: 2 },
    )
    expect(state.selection.indices[DIAL.adjective]).toBe(0)
    expect(state.generation).toBe(0)
  })

  it('move-active skips disabled dials and wraps', () => {
    // Default state: only Subjekt, Verb and Objekt are enabled.
    const state = run(
      { type: 'activate', dial: DIAL.subject },
      { type: 'move-active', direction: 1 },
    )
    expect(state.active).toBe(DIAL.verb)
    const wrapped = run(
      { type: 'activate', dial: DIAL.object },
      { type: 'move-active', direction: 1 },
    )
    expect(wrapped.active).toBe(DIAL.subject)
  })

  it('moves the active marker off a dial its own toggle just disabled', () => {
    const state = run(
      { type: 'toggle', key: 'voice' },
      { type: 'activate', dial: DIAL.voice },
      { type: 'toggle', key: 'voice' },
    )
    expect(state.active).toBe(DIAL.subject)
  })

  it('enabling the dative adds the recipient and pins it back on disable', () => {
    const state = run(
      { type: 'toggle', key: 'dative' },
      { type: 'select', dial: DIAL.recipient, index: 3 },
    )
    expect(state.history[0].de).toBe('Der Mann öffnet den Kindern eine Tür.')
    const off = reduce(state, { type: 'toggle', key: 'dative' })
    expect(off.selection.indices[DIAL.recipient]).toBe(0)
    expect(off.history[0].de).toBe('Der Mann öffnet eine Tür.')
  })

  it('article switches recompose the sentence; the dative switch resets with its dimension', () => {
    const state = run(
      { type: 'toggle', key: 'subjectIndefinite' },
      { type: 'toggle', key: 'dative' },
      { type: 'toggle', key: 'recipientIndefinite' },
    )
    expect(state.history[0].de).toBe('Ein Mann öffnet einer Frau eine Tür.')
    const off = reduce(state, { type: 'toggle', key: 'dative' })
    expect(off.selection.toggles.recipientIndefinite).toBe(false)
    expect(off.selection.toggles.subjectIndefinite).toBe(true)
    expect(off.history[0].de).toBe('Ein Mann öffnet eine Tür.')
  })

  it('enabling the adjective adds it to the sentence and enables the dial', () => {
    const state = run(
      { type: 'toggle', key: 'adjective' },
      { type: 'select', dial: DIAL.adjective, index: 2 },
    )
    expect(state.history[0].de).toBe('Der Mann öffnet eine kaputte Tür.')
  })

  it('applies A1, A2, B1 presets and switches back to Custom on manual toggle adjustments', () => {
    const a1 = run({ type: 'preset', id: 'a1' })
    expect(activePreset(a1.selection.toggles)).toBe('a1')
    expect(a1.active).toBe(DIAL.person)
    expect(a1.history[0].de).toBe('Ich öffne eine Tür.')

    // Manual toggle switches to Custom.
    const customFromA1 = reduce(a1, { type: 'toggle', key: 'negation' })
    expect(activePreset(customFromA1.selection.toggles)).toBe('custom')
    expect(customFromA1.history[0].de).toBe('Ich öffne keine Tür.')

    // A2 adds tenses, adjectives and dative (and clears negation back to A2 preset).
    const a2 = reduce(customFromA1, { type: 'preset', id: 'a2' })
    expect(activePreset(a2.selection.toggles)).toBe('a2')
    expect(a2.history[0].de).toBe('Ich öffne der Frau eine alte Tür.')
    const a2Perfekt = run(
      { type: 'preset', id: 'a2' },
      { type: 'select', dial: DIAL.tense, index: 2 },
      { type: 'select', dial: DIAL.satzart, index: 2 },
    )
    expect(a2Perfekt.history[0].de).toBe('…, weil ich der Frau eine alte Tür geöffnet habe.')

    // B1 adds passive voice; stepping back down to A1 resets disabled dials and active marker.
    const b1 = reduce(a2Perfekt, { type: 'preset', id: 'b1' })
    expect(activePreset(b1.selection.toggles)).toBe('b1')
    const b1Passiv = run(
      { type: 'preset', id: 'b1' },
      { type: 'toggle', key: 'recipientIndefinite' },
      { type: 'select', dial: DIAL.voice, index: 1 },
      { type: 'select', dial: DIAL.tense, index: 2 },
    )
    expect(activePreset(b1Passiv.selection.toggles)).toBe('b1')
    expect(b1Passiv.history[0].de).toBe('Eine alte Tür ist einer Frau von mir geöffnet worden.')

    const backToA1 = reduce(b1Passiv, { type: 'preset', id: 'a1' })
    expect(activePreset(backToA1.selection.toggles)).toBe('a1')
    expect(backToA1.selection.indices[DIAL.tense]).toBe(0)
    expect(backToA1.selection.indices[DIAL.voice]).toBe(0)
    expect(backToA1.selection.toggles.recipientIndefinite).toBe(false)
    expect(backToA1.active).toBe(DIAL.person)
  })

  it('randomize selects valid indices for enabled dials while keeping disabled dials at 0', () => {
    // Only subject, verb, object are enabled by default
    const state = run({ type: 'randomize' })
    expect(state.selection.indices[DIAL.tense]).toBe(0)
    expect(state.selection.indices[DIAL.voice]).toBe(0)
    expect(state.selection.indices[DIAL.subject]).toBeGreaterThanOrEqual(0)
    expect(state.selection.indices[DIAL.subject]).toBeLessThan(4)
    expect(state.selection.indices[DIAL.verb]).toBeGreaterThanOrEqual(0)
    expect(state.selection.indices[DIAL.verb]).toBeLessThan(4)
    expect(state.selection.indices[DIAL.object]).toBeGreaterThanOrEqual(0)
    expect(state.selection.indices[DIAL.object]).toBeLessThan(3)
  })

  it('randomize selects valid indices across all 9 Person values when enabled', () => {
    const state = run({ type: 'toggle', key: 'person' }, { type: 'randomize' })
    expect(state.selection.indices[DIAL.person]).toBeGreaterThanOrEqual(0)
    expect(state.selection.indices[DIAL.person]).toBeLessThan(DIALS[DIAL.person].values.length)
  })

  it('randomizes into newly appended accusative and dative pronouns', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99)
    try {
      const state = run(
        { type: 'toggle', key: 'objectPronoun' },
        { type: 'toggle', key: 'dative' },
        { type: 'toggle', key: 'dativePronoun' },
        { type: 'randomize' },
      )
      expect(state.selection.indices[DIAL.accPronoun]).toBe(8)
      expect(state.selection.indices[DIAL.datPronoun]).toBe(8)
      expect(state.history[0].de).toBe('Die Kinder machen Sie Ihnen zu.')
    } finally {
      random.mockRestore()
    }
  })

  it('randomize respects modal restriction on tense (only Präsens / Präteritum)', () => {
    const state = run(
      { type: 'toggle', key: 'modal' },
      { type: 'toggle', key: 'tenses' },
      { type: 'randomize' },
    )
    // Tense must be 0 (Präsens) or 1 (Präteritum)
    expect(state.selection.indices[DIAL.tense]).toBeLessThan(2)
  })

  it('set-selection replaces the selection and clamps active dial if needed', () => {
    const custom = makeInitialState().selection
    custom.toggles.tenses = true
    custom.indices[DIAL.tense] = 2

    const state = run({ type: 'set-selection', selection: custom })
    expect(state.selection.indices[DIAL.tense]).toBe(2)
    expect(state.selection.toggles.tenses).toBe(true)
  })
})
