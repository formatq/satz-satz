import {
  compose,
  DIAL,
  DIALS,
  initialSelection,
  isDialDisabled,
  isValueAvailable,
  PRESETS,
} from '../de/grammar'
import { diffTokens } from './diff'
import { stepClamped } from './navigation'
import type { PresetId, Selection, SentenceVariant, Toggles } from './types'

export interface HistoryEntry {
  id: number
  de: string
  ru: string
  en: string
}

export interface AppState {
  selection: Selection
  active: number
  /** Monotonic counter: bumps on every sentence change, drives diff/animation keys. */
  generation: number
  /** Per-token "changed since previous sentence" flags for the current sentence. */
  changed: boolean[]
  history: HistoryEntry[]
}

export type Action =
  | { type: 'spin'; dial: number | 'active'; direction: 1 | -1 }
  | { type: 'select'; dial: number; index: number }
  | { type: 'activate'; dial: number }
  | { type: 'move-active'; direction: 1 | -1 }
  | { type: 'toggle'; key: keyof Toggles }
  | { type: 'preset'; id: PresetId }
  | { type: 'randomize' }
  | { type: 'set-selection'; selection: Selection }

const HISTORY_CAP = 50

export function sentenceText(variant: SentenceVariant): string {
  return variant.de.map(([text]) => text).join(' ') + variant.end
}

export function makeInitialState(overrideSelection?: Selection): AppState {
  const selection = overrideSelection ?? initialSelection()
  const variant = compose(selection)
  return {
    selection,
    active: 0,
    generation: 0,
    changed: diffTokens(null, variant.de),
    history: [{ id: 0, de: sentenceText(variant), ru: variant.ru, en: variant.en }],
  }
}

/**
 * Commits a new selection: recomposes the sentence, diffs it against the
 * previous one and pushes history — but only if the sentence or its meaning
 * actually changed (a toggle flipped while its dimension sits at the default
 * changes nothing; sie (they) vs Sie (formal) shares German text in Hauptsatz
 * while changing meaning).
 */
function withSelection(state: AppState, selection: Selection, active: number): AppState {
  const prev = compose(state.selection)
  const next = compose(selection)
  const de = sentenceText(next)
  if (de === sentenceText(prev) && next.ru === prev.ru && next.en === prev.en) {
    return { ...state, selection, active }
  }
  const generation = state.generation + 1
  const entry = { id: generation, de, ru: next.ru, en: next.en }
  const top = state.history[0]
  const sameAsTop = top?.de === de && top.ru === next.ru && top.en === next.en
  const history = sameAsTop ? state.history : [entry, ...state.history].slice(0, HISTORY_CAP)
  return {
    ...state,
    selection,
    active,
    generation,
    changed: diffTokens(prev.de, next.de),
    history,
  }
}

function applyToggleChange(state: AppState, rawToggles: Toggles): AppState {
  const nextToggles = { ...rawToggles }
  const indices = state.selection.indices.slice()
  // A dial disabled by its toggle pins back to the default value, so the
  // greyed-out dial and the sentence agree.
  if (!nextToggles.tenses) indices[DIAL.tense] = 0
  if (!nextToggles.voice) indices[DIAL.voice] = 0
  if (!nextToggles.satzart) indices[DIAL.satzart] = 0
  if (!nextToggles.person) indices[DIAL.person] = 0
  if (!nextToggles.modal) indices[DIAL.modal] = 0
  if (!nextToggles.objectPronoun) indices[DIAL.accPronoun] = 0
  if (!nextToggles.dative) {
    indices[DIAL.recipient] = 0
    // The article switch and the pronoun mode belong to the dative dimension.
    nextToggles.recipientIndefinite = false
    nextToggles.dativePronoun = false
  }
  if (!nextToggles.dativePronoun) indices[DIAL.datPronoun] = 0
  // A value made unavailable (e.g. Perfekt/Futur I when a modal turns on)
  // snaps to the first available one.
  for (let dial = 0; dial < DIALS.length; dial++) {
    if (!isValueAvailable(dial, indices[dial], nextToggles)) {
      const first = DIALS[dial].values.findIndex((_, index) =>
        isValueAvailable(dial, index, nextToggles),
      )
      if (first !== -1) indices[dial] = first
    }
  }
  const active = isDialDisabled(state.active, nextToggles)
    ? DIALS.findIndex((_, dial) => !isDialDisabled(dial, nextToggles))
    : state.active
  return withSelection(state, { indices, toggles: nextToggles }, active)
}

export function reduce(state: AppState, action: Action): AppState {
  const { toggles } = state.selection
  switch (action.type) {
    case 'activate':
      if (isDialDisabled(action.dial, toggles) || action.dial === state.active) return state
      return { ...state, active: action.dial }

    case 'move-active': {
      const n = DIALS.length
      for (let step = 1; step <= n; step++) {
        const dial = (((state.active + action.direction * step) % n) + n) % n
        if (!isDialDisabled(dial, toggles)) {
          return dial === state.active ? state : { ...state, active: dial }
        }
      }
      return state
    }

    case 'spin': {
      const dial = action.dial === 'active' ? state.active : action.dial
      if (isDialDisabled(dial, toggles)) return state
      const current = state.selection.indices[dial]
      const next = stepClamped(DIALS[dial].values.length, current, action.direction, (index) =>
        isValueAvailable(dial, index, toggles),
      )
      if (next === current) return dial === state.active ? state : { ...state, active: dial }
      const indices = state.selection.indices.slice()
      indices[dial] = next
      return withSelection(state, { ...state.selection, indices }, dial)
    }

    case 'select': {
      const { dial, index } = action
      if (isDialDisabled(dial, toggles) || !isValueAvailable(dial, index, toggles)) return state
      if (index === state.selection.indices[dial]) {
        return dial === state.active ? state : { ...state, active: dial }
      }
      const indices = state.selection.indices.slice()
      indices[dial] = index
      return withSelection(state, { ...state.selection, indices }, dial)
    }

    case 'toggle':
      return applyToggleChange(state, { ...toggles, [action.key]: !toggles[action.key] })

    case 'preset':
      return applyToggleChange(state, { ...toggles, ...PRESETS[action.id] })

    case 'set-selection': {
      const active = isDialDisabled(state.active, action.selection.toggles)
        ? DIALS.findIndex((_, dial) => !isDialDisabled(dial, action.selection.toggles))
        : state.active
      return withSelection(state, action.selection, active)
    }

    case 'randomize': {
      let nextIndices = state.selection.indices.slice()
      const prevText = sentenceText(compose(state.selection))
      for (let attempt = 0; attempt < 10; attempt++) {
        const candidate = state.selection.indices.slice()
        for (let dial = 0; dial < DIALS.length; dial++) {
          if (isDialDisabled(dial, toggles)) continue
          const available: number[] = []
          for (let i = 0; i < DIALS[dial].values.length; i++) {
            if (isValueAvailable(dial, i, toggles)) {
              available.push(i)
            }
          }
          if (available.length > 0) {
            candidate[dial] = available[Math.floor(Math.random() * available.length)]
          }
        }
        nextIndices = candidate
        if (sentenceText(compose({ indices: candidate, toggles })) !== prevText) {
          break
        }
      }
      return withSelection(state, { ...state.selection, indices: nextIndices }, state.active)
    }
  }
}
