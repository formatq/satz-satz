// Runtime sentence composer. The pregenerated-JSON approach of v1 stopped
// scaling once object, adjective and pronoun modes multiplied the variant
// space into the thousands; the same hand-encoded tables now compose the
// sentence on the fly (still synchronous, still zero network requests).

import type { GrammaticalCase, Lang, PresetChoice, PresetId, Selection, SentenceVariant, Toggles, Token } from '../lib/types'

// ---------------------------------------------------------------------------
// Tables

type RuGender = 'm' | 'f' | 'n' | 'pl'

// Conjugation index into the six-row paradigm: ich·du·er·wir·ihr·sie.
type Person = 0 | 1 | 2 | 3 | 4 | 5

interface Subject {
  de: string
  von: string
  /** Indefinite variants; the plural takes the bare noun (Kinder, von Kindern). Pronouns carry no article and omit all four. */
  ein?: string
  vonEin?: string
  enA?: string
  enByA?: string
  person: Person
  /** Russian conjugation row when it differs from German `person` (formal Sie uses 3pl in German, 2pl in Russian). */
  ruPerson?: Person
  ru: string
  ruGender: RuGender
  ruInstr: string
  en: string
  enBy: string
}

const SUBJECTS: Subject[] = [
  {
    de: 'der Mann', von: 'vom Mann', ein: 'ein Mann', vonEin: 'von einem Mann', person: 2, ru: 'мужчина', ruGender: 'm', ruInstr: 'мужчиной', en: 'the man', enBy: 'by the man', enA: 'a man', enByA: 'by a man',
  },
  {
    de: 'die Frau', von: 'von der Frau', ein: 'eine Frau', vonEin: 'von einer Frau', person: 2, ru: 'женщина', ruGender: 'f', ruInstr: 'женщиной', en: 'the woman', enBy: 'by the woman', enA: 'a woman', enByA: 'by a woman',
  },
  {
    de: 'das Kind', von: 'vom Kind', ein: 'ein Kind', vonEin: 'von einem Kind', person: 2, ru: 'ребёнок', ruGender: 'm', ruInstr: 'ребёнком', en: 'the child', enBy: 'by the child', enA: 'a child', enByA: 'by a child',
  },
  {
    de: 'die Kinder', von: 'von den Kindern', ein: 'Kinder', vonEin: 'von Kindern', person: 5, ru: 'дети', ruGender: 'pl', ruInstr: 'детьми', en: 'the children', enBy: 'by the children', enA: 'children', enByA: 'by children',
  },
]

interface PersonalPronoun extends Subject {
  acc: { de: string; ru: string }
  dat: Pick<Recipient, 'de' | 'ru' | 'ruFor'>
  enObject: string
  hint?: Record<Lang, string>
}

const PERSONS: PersonalPronoun[] = [
  {
    de: 'ich', von: 'von mir', person: 0, ru: 'я', ruGender: 'm', ruInstr: 'мной', en: 'I', enBy: 'by me',
    acc: { de: 'mich', ru: 'меня' }, dat: { de: 'mir', ru: 'мне', ruFor: 'для меня' }, enObject: 'me',
  },
  {
    de: 'du', von: 'von dir', person: 1, ru: 'ты', ruGender: 'm', ruInstr: 'тобой', en: 'you', enBy: 'by you',
    acc: { de: 'dich', ru: 'тебя' }, dat: { de: 'dir', ru: 'тебе', ruFor: 'для тебя' }, enObject: 'you',
  },
  {
    de: 'er', von: 'von ihm', person: 2, ru: 'он', ruGender: 'm', ruInstr: 'им', en: 'he', enBy: 'by him',
    acc: { de: 'ihn', ru: 'его' }, dat: { de: 'ihm', ru: 'ему', ruFor: 'для него' }, enObject: 'him',
  },
  {
    de: 'sie', von: 'von ihr', person: 2, hint: { en: 'she', ru: 'она' }, ru: 'она', ruGender: 'f', ruInstr: 'ей', en: 'she', enBy: 'by her',
    acc: { de: 'sie', ru: 'её' }, dat: { de: 'ihr', ru: 'ей', ruFor: 'для неё' }, enObject: 'her',
  },
  {
    de: 'es', von: 'von ihm', person: 2, ru: 'оно', ruGender: 'n', ruInstr: 'им', en: 'it', enBy: 'by it',
    acc: { de: 'es', ru: 'его' }, dat: { de: 'ihm', ru: 'ему', ruFor: 'для него' }, enObject: 'it',
  },
  {
    de: 'wir', von: 'von uns', person: 3, ru: 'мы', ruGender: 'pl', ruInstr: 'нами', en: 'we', enBy: 'by us',
    acc: { de: 'uns', ru: 'нас' }, dat: { de: 'uns', ru: 'нам', ruFor: 'для нас' }, enObject: 'us',
  },
  {
    de: 'ihr', von: 'von euch', person: 4, ru: 'вы', ruGender: 'pl', ruInstr: 'вами', en: 'you', enBy: 'by you',
    acc: { de: 'euch', ru: 'вас' }, dat: { de: 'euch', ru: 'вам', ruFor: 'для вас' }, enObject: 'you',
  },
  {
    de: 'sie', von: 'von ihnen', person: 5, hint: { en: 'they', ru: 'они' }, ru: 'они', ruGender: 'pl', ruInstr: 'ими', en: 'they', enBy: 'by them',
    acc: { de: 'sie', ru: 'их' }, dat: { de: 'ihnen', ru: 'им', ruFor: 'для них' }, enObject: 'them',
  },
  {
    de: 'Sie', von: 'von Ihnen', person: 5, ruPerson: 4, hint: { en: 'formal you', ru: 'Вы, вежл.' }, ru: 'Вы', ruGender: 'pl', ruInstr: 'Вами', en: 'you', enBy: 'by you',
    acc: { de: 'Sie', ru: 'Вас' }, dat: { de: 'Ihnen', ru: 'Вам', ruFor: 'для Вас' }, enObject: 'you',
  },
]

interface Verb {
  lemma: string
  sep: string | null
  /** Six finite forms each, indexed by Person: ich·du·er·wir·ihr·sie. */
  praesens: string[]
  praeteritum: string[]
  partizip2: string
  en: { base: string; s3: string; past: string; part: string }
  ru: {
    /** Perfective infinitive, for modal constructions (может открыть). */
    inf: string
    /** Six forms indexed by Person: я·ты·он·мы·вы·они. */
    pres: string[]
    fut: string[]
    past: Record<RuGender, string>
    passivPres: string[]
    passivPart: Record<RuGender, string>
  }
}

const VERBS: Verb[] = [
  {
    lemma: 'öffnen', sep: null,
    en: { base: 'open', s3: 'opens', past: 'opened', part: 'opened' },
    praesens: ['öffne', 'öffnest', 'öffnet', 'öffnen', 'öffnet', 'öffnen'],
    praeteritum: ['öffnete', 'öffnetest', 'öffnete', 'öffneten', 'öffnetet', 'öffneten'],
    partizip2: 'geöffnet',
    ru: {
      inf: 'открыть',
      pres: ['открываю', 'открываешь', 'открывает', 'открываем', 'открываете', 'открывают'],
      fut: ['открою', 'откроешь', 'откроет', 'откроем', 'откроете', 'откроют'],
      past: { m: 'открыл', f: 'открыла', n: 'открыло', pl: 'открыли' },
      passivPres: ['открываюсь', 'открываешься', 'открывается', 'открываемся', 'открываетесь', 'открываются'],
      passivPart: { m: 'открыт', f: 'открыта', n: 'открыто', pl: 'открыты' },
    },
  },
  {
    lemma: 'reparieren', sep: null,
    en: { base: 'repair', s3: 'repairs', past: 'repaired', part: 'repaired' },
    praesens: ['repariere', 'reparierst', 'repariert', 'reparieren', 'repariert', 'reparieren'],
    praeteritum: ['reparierte', 'repariertest', 'reparierte', 'reparierten', 'repariertet', 'reparierten'],
    partizip2: 'repariert',
    ru: {
      inf: 'отремонтировать',
      pres: ['ремонтирую', 'ремонтируешь', 'ремонтирует', 'ремонтируем', 'ремонтируете', 'ремонтируют'],
      fut: ['отремонтирую', 'отремонтируешь', 'отремонтирует', 'отремонтируем', 'отремонтируете', 'отремонтируют'],
      past: { m: 'отремонтировал', f: 'отремонтировала', n: 'отремонтировало', pl: 'отремонтировали' },
      passivPres: ['ремонтируюсь', 'ремонтируешься', 'ремонтируется', 'ремонтируемся', 'ремонтируетесь', 'ремонтируются'],
      passivPart: { m: 'отремонтирован', f: 'отремонтирована', n: 'отремонтировано', pl: 'отремонтированы' },
    },
  },
  {
    lemma: 'aufmachen', sep: 'auf',
    en: { base: 'open', s3: 'opens', past: 'opened', part: 'opened' },
    praesens: ['mache', 'machst', 'macht', 'machen', 'macht', 'machen'],
    praeteritum: ['machte', 'machtest', 'machte', 'machten', 'machtet', 'machten'],
    partizip2: 'aufgemacht',
    ru: {
      inf: 'открыть',
      pres: ['открываю', 'открываешь', 'открывает', 'открываем', 'открываете', 'открывают'],
      fut: ['открою', 'откроешь', 'откроет', 'откроем', 'откроете', 'откроют'],
      past: { m: 'открыл', f: 'открыла', n: 'открыло', pl: 'открыли' },
      passivPres: ['открываюсь', 'открываешься', 'открывается', 'открываемся', 'открываетесь', 'открываются'],
      passivPart: { m: 'открыт', f: 'открыта', n: 'открыто', pl: 'открыты' },
    },
  },
  {
    lemma: 'zumachen', sep: 'zu',
    en: { base: 'close', s3: 'closes', past: 'closed', part: 'closed' },
    praesens: ['mache', 'machst', 'macht', 'machen', 'macht', 'machen'],
    praeteritum: ['machte', 'machtest', 'machte', 'machten', 'machtet', 'machten'],
    partizip2: 'zugemacht',
    ru: {
      inf: 'закрыть',
      pres: ['закрываю', 'закрываешь', 'закрывает', 'закрываем', 'закрываете', 'закрывают'],
      fut: ['закрою', 'закроешь', 'закроет', 'закроем', 'закроете', 'закроют'],
      past: { m: 'закрыл', f: 'закрыла', n: 'закрыло', pl: 'закрыли' },
      passivPres: ['закрываюсь', 'закрываешься', 'закрывается', 'закрываемся', 'закрываетесь', 'закрываются'],
      passivPart: { m: 'закрыт', f: 'закрыта', n: 'закрыто', pl: 'закрыты' },
    },
  },
]

/** Auxiliary paradigms, indexed by Person. */
const HABEN = ['habe', 'hast', 'hat', 'haben', 'habt', 'haben']
const WERDEN = ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden']
const WURDEN = ['wurde', 'wurdest', 'wurde', 'wurden', 'wurdet', 'wurden']
const SEIN = ['bin', 'bist', 'ist', 'sind', 'seid', 'sind']

interface Modal {
  lemma: string
  /** Six finite forms each, indexed by Person (note the irregular singular: kann/muss/will). */
  praesens: string[]
  praeteritum: string[]
  /** English: `can` is a true modal; müssen/wollen go periphrastic (have to / want to) with do-support. */
  en: { can: true; past: string } | { can?: undefined; base: string; s3: string; past: string }
  ru: {
    /** By person: могу·можешь·может·… */
    pres: string[]
    /** Overrides `pres` when the Russian form agrees in gender instead (должен/должна). */
    presGender?: Record<RuGender, string>
    past: Record<RuGender, string>
  }
}

const MODALS: Modal[] = [
  {
    lemma: 'können',
    en: { can: true, past: 'could' },
    praesens: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'],
    praeteritum: ['konnte', 'konntest', 'konnte', 'konnten', 'konntet', 'konnten'],
    ru: {
      pres: ['могу', 'можешь', 'может', 'можем', 'можете', 'могут'],
      past: { m: 'мог', f: 'могла', n: 'могло', pl: 'могли' },
    },
  },
  {
    lemma: 'müssen',
    en: { base: 'have to', s3: 'has to', past: 'had to' },
    praesens: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'],
    praeteritum: ['musste', 'musstest', 'musste', 'mussten', 'musstet', 'mussten'],
    ru: {
      pres: ['должен', 'должен', 'должен', 'должны', 'должны', 'должны'],
      presGender: { m: 'должен', f: 'должна', n: 'должно', pl: 'должны' },
      past: { m: 'должен был', f: 'должна была', n: 'должно было', pl: 'должны были' },
    },
  },
  {
    lemma: 'wollen',
    en: { base: 'want to', s3: 'wants to', past: 'wanted to' },
    praesens: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'],
    praeteritum: ['wollte', 'wolltest', 'wollte', 'wollten', 'wolltet', 'wollten'],
    ru: {
      pres: ['хочу', 'хочешь', 'хочет', 'хотим', 'хотите', 'хотят'],
      past: { m: 'хотел', f: 'хотела', n: 'хотело', pl: 'хотели' },
    },
  },
]

interface Obj {
  de: string
  noun: string
  gender: 'm' | 'f' | 'n'
  artNom: string
  artAcc: string
  einNom: string
  einAcc: string
  ru: string
  ruAcc: string
  ruGender: 'm' | 'f' | 'n'
  en: string
}

// Three genders — all three can be opened, closed and repaired, so every
// verb × object combination stays grammatical AND sensible.
const OBJECTS: Obj[] = [
  {
    de: 'die Tür', noun: 'Tür', gender: 'f', artNom: 'die', artAcc: 'die', einNom: 'eine', einAcc: 'eine',
    ru: 'дверь', ruAcc: 'дверь', ruGender: 'f', en: 'door',
  },
  {
    de: 'der Schrank', noun: 'Schrank', gender: 'm', artNom: 'der', artAcc: 'den', einNom: 'ein', einAcc: 'einen',
    ru: 'шкаф', ruAcc: 'шкаф', ruGender: 'm', en: 'cupboard',
  },
  {
    de: 'das Fenster', noun: 'Fenster', gender: 'n', artNom: 'das', artAcc: 'das', einNom: 'ein', einAcc: 'ein',
    ru: 'окно', ruAcc: 'окно', ruGender: 'n', en: 'window',
  },
]

// Keep existing accusative and dative indices stable in shared links.
const ACC_PRONOUNS = [2, 3, 4, 0, 1, 5, 6, 7, 8].map((index) => PERSONS[index])
const DAT_PRONOUNS = [0, 1, 2, 3, 5, 6, 7, 4, 8].map((index) => {
  const p = PERSONS[index]
  const en = `for ${p.enObject}`
  return {
    ...p.dat,
    ein: p.dat.de,
    en,
    enA: en,
    hint: p.dat.de === 'ihm' ? { en: p.en, ru: p.ru } : p.hint,
  }
})

interface Adjective {
  de: string
  en: string
  ru: { m: string; f: string; n: string; fAcc: string }
}

const ADJECTIVES: Adjective[] = [
  { de: 'alt', en: 'old', ru: { m: 'старый', f: 'старая', n: 'старое', fAcc: 'старую' } },
  { de: 'neu', en: 'new', ru: { m: 'новый', f: 'новая', n: 'новое', fAcc: 'новую' } },
  { de: 'kaputt', en: 'broken', ru: { m: 'сломанный', f: 'сломанная', n: 'сломанное', fAcc: 'сломанную' } },
]

interface Recipient {
  de: string
  /** Indefinite dative (einer Frau); the plural takes the bare noun (Kindern). */
  ein: string
  /** Russian dative, for the active clause (открывает женщине дверь). */
  ru: string
  /** для + genitive, for the passive clause (открывается мужчиной для женщины). */
  ruFor: string
  en: string
  enA: string
}

// The benefactive dative combines with every verb × object pair (öffnet der
// Frau die Tür, repariert dem Kind den Schrank), so the recipient is a third
// participant on top of the existing inventories, not a new verb class. The
// nouns repeat the Subjekt dial on purpose: the learner sees der → dem,
// die → der, die → den on words they already know. die Frau leads so the
// default doesn't collide with the default subject der Mann.
const RECIPIENTS: Recipient[] = [
  { de: 'der Frau', ein: 'einer Frau', ru: 'женщине', ruFor: 'для женщины', en: 'for the woman', enA: 'for a woman' },
  { de: 'dem Kind', ein: 'einem Kind', ru: 'ребёнку', ruFor: 'для ребёнка', en: 'for the child', enA: 'for a child' },
  { de: 'dem Mann', ein: 'einem Mann', ru: 'мужчине', ruFor: 'для мужчины', en: 'for the man', enA: 'for a man' },
  { de: 'den Kindern', ein: 'Kindern', ru: 'детям', ruFor: 'для детей', en: 'for the children', enA: 'for children' },
]

export const TENSES = ['Präsens', 'Präteritum', 'Perfekt', 'Futur I'] as const
export const VOICES = ['Aktiv', 'Passiv'] as const

// Keep the first three indices stable for existing shared links.
const SATZARTEN = [
  { de: 'Hauptsatz', frame: 'Hauptsatz' },
  { de: 'Frage', frame: 'Frage' },
  { de: 'weil', frame: 'Nebensatz', en: 'because', ru: 'потому что' },
  { de: 'dass', frame: 'Nebensatz', en: 'that', ru: 'что' },
  { de: 'wenn', frame: 'Nebensatz', en: 'if', ru: 'если' },
  { de: 'obwohl', frame: 'Nebensatz', en: 'although', ru: 'хотя' },
] as const

type Tense = (typeof TENSES)[number]
type Voice = (typeof VOICES)[number]
type Satzart = (typeof SATZARTEN)[number]['frame']

// ---------------------------------------------------------------------------
// Dial configuration (consumed by the UI and the reducer)

// Later additions are appended so the existing dial indices stay stable.
export const DIAL = { subject: 0, person: 1, verb: 2, modal: 3, object: 4, adjective: 5, tense: 6, voice: 7, satzart: 8, recipient: 9, accPronoun: 10, datPronoun: 11 } as const

export interface DialSpec {
  id: 'subject' | 'person' | 'verb' | 'modal' | 'object' | 'adjective' | 'tense' | 'voice' | 'satzart' | 'recipient' | 'accPronoun' | 'datPronoun'
  label: string
  values: string[]
}

export const DIALS: DialSpec[] = [
  { id: 'subject', label: 'Subjekt', values: SUBJECTS.map((s) => s.de) },
  { id: 'person', label: 'Person', values: PERSONS.map((p) => p.de) },
  { id: 'verb', label: 'Verb', values: VERBS.map((v) => v.lemma) },
  { id: 'modal', label: 'Modalverb', values: MODALS.map((m) => m.lemma) },
  { id: 'object', label: 'Objekt', values: OBJECTS.map((o) => o.de) },
  { id: 'adjective', label: 'Adjektiv', values: ADJECTIVES.map((a) => a.de) },
  { id: 'tense', label: 'Zeitform', values: [...TENSES] },
  { id: 'voice', label: 'Genus Verbi', values: [...VOICES] },
  { id: 'satzart', label: 'Satzart', values: SATZARTEN.map((s) => s.de) },
  { id: 'recipient', label: 'Dativobjekt', values: RECIPIENTS.map((r) => r.de) },
  { id: 'accPronoun', label: 'Pronomen (Akkusativ)', values: ACC_PRONOUNS.map((p) => p.acc.de) },
  { id: 'datPronoun', label: 'Pronomen (Dativ)', values: DAT_PRONOUNS.map((p) => p.de) },
]

/** Per-value glosses for dials with homographs (e.g. the three sie/Sie pronouns). */
export function dialHints(dial: number, lang: Lang): (string | undefined)[] {
  switch (DIALS[dial].id) {
    case 'person':
      return PERSONS.map((p) => p.hint?.[lang])
    case 'accPronoun':
      return ACC_PRONOUNS.map((p) =>
        p.acc.de === 'sie' && p.ruGender === 'f'
          ? lang === 'en' ? 'fem. singular' : 'ж. р., ед. ч.'
          : p.hint?.[lang],
      )
    case 'datPronoun':
      return DAT_PRONOUNS.map((p) => p.hint?.[lang])
    default:
      return []
  }
}

export type MenuToggleKey =
  | 'person'
  | 'modal'
  | 'dative'
  | 'adjective'
  | 'tenses'
  | 'voice'
  | 'satzart'
  | 'negation'
  | 'objectPronoun'
  | 'dativePronoun'

/** Everything configurable, in hamburger-menu order: dials first, then features. */
export const MENU_TOGGLES: { key: MenuToggleKey; label: string }[] = [
  { key: 'person', label: 'Subjekt als Pronomen' },
  { key: 'modal', label: 'Modalverb' },
  { key: 'dative', label: 'Dativobjekt' },
  { key: 'adjective', label: 'Adjektiv' },
  { key: 'tenses', label: 'Zeitform' },
  { key: 'voice', label: 'Genus Verbi' },
  { key: 'satzart', label: 'Satzart' },
  { key: 'negation', label: 'Negation' },
  { key: 'objectPronoun', label: 'Akkusativ als Pronomen' },
  { key: 'dativePronoun', label: 'Dativ als Pronomen' },
]

export const PRESET_IDS: readonly PresetId[] = ['a1', 'a2', 'b1']

/**
 * Named selections of existing menu settings (per-phrase article switches stay outside).
 * A1 covers basic clauses, questions, and subject pronouns; A2 adds past tenses,
 * adjectives, and dative; B1 adds passive voice.
 */
export const PRESETS: Record<PresetId, Record<MenuToggleKey, boolean>> = {
  a1: {
    person: true,
    modal: false,
    dative: false,
    adjective: false,
    tenses: false,
    voice: false,
    satzart: true,
    negation: false,
    objectPronoun: false,
    dativePronoun: false,
  },
  a2: {
    person: true,
    modal: false,
    dative: true,
    adjective: true,
    tenses: true,
    voice: false,
    satzart: true,
    negation: false,
    objectPronoun: false,
    dativePronoun: false,
  },
  b1: {
    person: true,
    modal: false,
    dative: true,
    adjective: true,
    tenses: true,
    voice: true,
    satzart: true,
    negation: false,
    objectPronoun: false,
    dativePronoun: false,
  },
}

export function activePreset(toggles: Toggles): PresetChoice {
  for (const id of PRESET_IDS) {
    const preset = PRESETS[id]
    if (MENU_TOGGLES.every(({ key }) => toggles[key] === preset[key])) {
      return id
    }
  }
  return 'custom'
}

/** Menu entries locked in the current state: a pronoun object takes no adjective,
 *  and the dative pronoun needs the dative dimension to exist first.
 *  (Articles moved out of the menu into per-selector der/ein switches.) */
export function isToggleLocked(key: keyof Toggles, toggles: Toggles): boolean {
  if (key === 'adjective') return toggles.objectPronoun
  if (key === 'dativePronoun') return !toggles.dative
  return false
}

export function initialSelection(): Selection {
  return {
    indices: DIALS.map(() => 0),
    // First impression is the simple app — Subjekt · Verb · Objekt only;
    // everything else is opened up from the hamburger menu over time.
    toggles: {
      tenses: false,
      voice: false,
      satzart: false,
      person: false,
      modal: false,
      adjective: false,
      indefinite: true,
      subjectIndefinite: false,
      recipientIndefinite: false,
      negation: false,
      objectPronoun: false,
      dativePronoun: false,
      dative: false,
    },
  }
}

export function isDialDisabled(dial: number, toggles: Toggles): boolean {
  switch (DIALS[dial].id) {
    // Noun and pronoun sources share one UI slot; exactly one drives at a time.
    case 'subject':
      return toggles.person
    case 'person':
      return !toggles.person
    case 'object':
      return toggles.objectPronoun
    case 'accPronoun':
      return !toggles.objectPronoun
    case 'modal':
      return !toggles.modal
    case 'adjective':
      // A pronoun object cannot carry an adjective ("die alte sie" is not a thing).
      return !toggles.adjective || toggles.objectPronoun
    case 'tense':
      return !toggles.tenses
    case 'voice':
      return !toggles.voice
    case 'satzart':
      return !toggles.satzart
    case 'recipient':
      return !toggles.dative || toggles.dativePronoun
    case 'datPronoun':
      return !toggles.dative || !toggles.dativePronoun
    default:
      return false
  }
}

export function isValueAvailable(dial: number, index: number, toggles: Toggles): boolean {
  // With a modal the app stays out of double-infinitive territory
  // (hat aufmachen können): Präsens and Präteritum only.
  return DIALS[dial].id !== 'tense' || !toggles.modal || index < 2
}

// ---------------------------------------------------------------------------
// German composition: one declarative frame per (tense × voice) cell.

interface Ctx {
  subject: Subject
  verb: Verb
  modal: Modal | null
  object: Obj
  adjective: Adjective | null
  recipient: Recipient | null
  /** When set, the pronoun replaces the accusative noun phrase entirely. */
  accPron: PersonalPronoun | null
  indef: boolean
  subjIndef: boolean
  recIndef: boolean
  neg: boolean
}

// German negates an indefinite noun phrase in its article (kein-) and
// everything else with `nicht` before the final verb cluster.
function usesKein(c: Ctx): boolean {
  return c.neg && c.indef && !c.accPron
}

function nichtTokens(c: Ctx): Token[] {
  return c.neg && !usesKein(c) ? [['nicht', 'other']] : []
}

// A standalone "von" precedes the dative phrase. Fused "vom" contains its article.
function nounPhrase(phrase: string, nounRole: Token[1], grammaticalCase: GrammaticalCase): Token[] {
  const words = phrase.split(' ')
  return words.map((word, i) => word === 'von'
    ? [word, 'art']
    : [word, i === words.length - 1 ? nounRole : 'art', grammaticalCase])
}

// Adjective ending in the noun phrase we reach (nominative/accusative,
// singular). Weak declension after der/die/das: -e, except masculine
// accusative -en. Mixed declension after ein-: the adjective carries the
// gender marker the article dropped (-er/-es), masculine accusative -en.
function adjectiveEnding(gender: 'm' | 'f' | 'n', kase: 'nom' | 'acc', indef: boolean): string {
  if (gender === 'm') return kase === 'acc' ? 'en' : indef ? 'er' : 'e'
  if (gender === 'n') return indef ? 'es' : 'e'
  return 'e'
}

function objectTokens(c: Ctx, kase: 'nom' | 'acc'): Token[] {
  const o = c.object
  if (c.accPron) return [[kase === 'nom' ? c.accPron.de : c.accPron.acc.de, 'obj', kase]]
  let article = c.indef
    ? kase === 'nom' ? o.einNom : o.einAcc
    : kase === 'nom' ? o.artNom : o.artAcc
  // kein- declines exactly like ein-: eine → keine, einen → keinen.
  if (usesKein(c)) article = `k${article}`
  const tokens: Token[] = [[article, 'art', kase]]
  if (c.adjective) {
    tokens.push([c.adjective.de + adjectiveEnding(o.gender, kase, c.indef), 'adj', kase])
  }
  tokens.push([o.noun, 'obj', kase])
  return tokens
}

type Slot = (c: Ctx) => Token[]

const subjPhrase: Slot = (c) =>
  nounPhrase(c.subjIndef ? c.subject.ein ?? c.subject.de : c.subject.de, 'subj', 'nom')
const recipientTokens = (c: Ctx): Token[] =>
  c.recipient ? nounPhrase(c.recIndef ? c.recipient.ein : c.recipient.de, 'obj', 'dat') : []
// `nicht` negates the predicate, so in every frame it lands right after the
// object (Aktiv) / the agent (Passiv), just before the final verb cluster.
// Mittelfeld order: the dative precedes an accusative noun (öffnet der Frau
// die Tür), but an accusative pronoun jumps ahead of it (öffnet sie der Frau).
const objPhrase: Slot = (c) => {
  const dat = recipientTokens(c)
  const acc = objectTokens(c, 'acc')
  return [...(c.accPron ? [...acc, ...dat] : [...dat, ...acc]), ...nichtTokens(c)]
}
const objAsSubject: Slot = (c) => objectTokens(c, 'nom')
// In Passiv the dative stays dative and precedes the von-agent:
// Die Tür wird der Frau vom Mann geöffnet.
const vonPhrase: Slot = (c) => [
  ...recipientTokens(c),
  ...nounPhrase(c.subjIndef ? c.subject.vonEin ?? c.subject.von : c.subject.von, 'subj', 'dat'),
  ...nichtTokens(c),
]
const finPraesens: Slot = (c) => [[c.verb.praesens[c.subject.person], 'verb']]
const finPraeteritum: Slot = (c) => [[c.verb.praeteritum[c.subject.person], 'verb']]
// Verb-final position (Nebensatz): a separable verb fuses back onto its
// finite form — "macht … auf" becomes "… aufmacht".
const finPraesensFused: Slot = (c) => [
  [(c.verb.sep ?? '') + c.verb.praesens[c.subject.person], 'verb'],
]
const finPraeteritumFused: Slot = (c) => [
  [(c.verb.sep ?? '') + c.verb.praeteritum[c.subject.person], 'verb'],
]
const prefix: Slot = (c) => (c.verb.sep ? [[c.verb.sep, 'prefix']] : [])
const partizip2: Slot = (c) => [[c.verb.partizip2, 'verb']]
const infinitiv: Slot = (c) => [[c.verb.lemma, 'verb']]
const auxHaben: Slot = (c) => [[HABEN[c.subject.person], 'aux']]
const auxWerden: Slot = (c) => [[WERDEN[c.subject.person], 'aux']]
// Passiv finite verbs agree with the promoted accusative object.
const passivePerson = (c: Ctx): Person => c.accPron?.person ?? 2
const passiveWerden: Slot = (c) => [[WERDEN[passivePerson(c)], 'aux']]
const passiveWurden: Slot = (c) => [[WURDEN[passivePerson(c)], 'aux']]
const passiveSein: Slot = (c) => [[SEIN[passivePerson(c)], 'aux']]
const worden: Slot = () => [['worden', 'aux']]
const werdenInf: Slot = () => [['werden', 'aux']]
// The modal takes the finite slot.
const modalPraesens: Slot = (c) => [[c.modal!.praesens[c.subject.person], 'aux']]
const modalPraeteritum: Slot = (c) => [[c.modal!.praeteritum[c.subject.person], 'aux']]
const passiveModalPraesens: Slot = (c) => [[c.modal!.praesens[passivePerson(c)], 'aux']]
const passiveModalPraeteritum: Slot = (c) => [[c.modal!.praeteritum[passivePerson(c)], 'aux']]

const FRAMES: Record<`${Satzart}|${Tense}|${Voice}`, Slot[]> = {
  // Hauptsatz: verb-second declarative.
  'Hauptsatz|Präsens|Aktiv': [subjPhrase, finPraesens, objPhrase, prefix],
  'Hauptsatz|Präteritum|Aktiv': [subjPhrase, finPraeteritum, objPhrase, prefix],
  'Hauptsatz|Perfekt|Aktiv': [subjPhrase, auxHaben, objPhrase, partizip2],
  'Hauptsatz|Futur I|Aktiv': [subjPhrase, auxWerden, objPhrase, infinitiv],
  'Hauptsatz|Präsens|Passiv': [objAsSubject, passiveWerden, vonPhrase, partizip2],
  'Hauptsatz|Präteritum|Passiv': [objAsSubject, passiveWurden, vonPhrase, partizip2],
  'Hauptsatz|Perfekt|Passiv': [objAsSubject, passiveSein, vonPhrase, partizip2, worden],
  'Hauptsatz|Futur I|Passiv': [objAsSubject, passiveWerden, vonPhrase, partizip2, werdenInf],
  // Frage (ja/nein): the finite verb moves to first position.
  'Frage|Präsens|Aktiv': [finPraesens, subjPhrase, objPhrase, prefix],
  'Frage|Präteritum|Aktiv': [finPraeteritum, subjPhrase, objPhrase, prefix],
  'Frage|Perfekt|Aktiv': [auxHaben, subjPhrase, objPhrase, partizip2],
  'Frage|Futur I|Aktiv': [auxWerden, subjPhrase, objPhrase, infinitiv],
  'Frage|Präsens|Passiv': [passiveWerden, objAsSubject, vonPhrase, partizip2],
  'Frage|Präteritum|Passiv': [passiveWurden, objAsSubject, vonPhrase, partizip2],
  'Frage|Perfekt|Passiv': [passiveSein, objAsSubject, vonPhrase, partizip2, worden],
  'Frage|Futur I|Passiv': [passiveWerden, objAsSubject, vonPhrase, partizip2, werdenInf],
  // Nebensatz: the finite verb moves to last position; separable
  // verbs fuse back together.
  'Nebensatz|Präsens|Aktiv': [subjPhrase, objPhrase, finPraesensFused],
  'Nebensatz|Präteritum|Aktiv': [subjPhrase, objPhrase, finPraeteritumFused],
  'Nebensatz|Perfekt|Aktiv': [subjPhrase, objPhrase, partizip2, auxHaben],
  'Nebensatz|Futur I|Aktiv': [subjPhrase, objPhrase, infinitiv, auxWerden],
  'Nebensatz|Präsens|Passiv': [objAsSubject, vonPhrase, partizip2, passiveWerden],
  'Nebensatz|Präteritum|Passiv': [objAsSubject, vonPhrase, partizip2, passiveWurden],
  'Nebensatz|Perfekt|Passiv': [objAsSubject, vonPhrase, partizip2, worden, passiveSein],
  'Nebensatz|Futur I|Passiv': [objAsSubject, vonPhrase, partizip2, werdenInf, passiveWerden],
}

// With a modal the finite slot holds the modal and the main verb becomes a
// final infinitive; Passiv adds the Infinitiv Passiv (partizip2 + werden).
// Tense is restricted to Präsens/Präteritum (see isValueAvailable).
type ModalTense = 'Präsens' | 'Präteritum'

const MODAL_FRAMES: Record<`${Satzart}|${ModalTense}|${Voice}`, Slot[]> = {
  'Hauptsatz|Präsens|Aktiv': [subjPhrase, modalPraesens, objPhrase, infinitiv],
  'Hauptsatz|Präteritum|Aktiv': [subjPhrase, modalPraeteritum, objPhrase, infinitiv],
  'Frage|Präsens|Aktiv': [modalPraesens, subjPhrase, objPhrase, infinitiv],
  'Frage|Präteritum|Aktiv': [modalPraeteritum, subjPhrase, objPhrase, infinitiv],
  'Nebensatz|Präsens|Aktiv': [subjPhrase, objPhrase, infinitiv, modalPraesens],
  'Nebensatz|Präteritum|Aktiv': [subjPhrase, objPhrase, infinitiv, modalPraeteritum],
  'Hauptsatz|Präsens|Passiv': [objAsSubject, passiveModalPraesens, vonPhrase, partizip2, werdenInf],
  'Hauptsatz|Präteritum|Passiv': [objAsSubject, passiveModalPraeteritum, vonPhrase, partizip2, werdenInf],
  'Frage|Präsens|Passiv': [passiveModalPraesens, objAsSubject, vonPhrase, partizip2, werdenInf],
  'Frage|Präteritum|Passiv': [passiveModalPraeteritum, objAsSubject, vonPhrase, partizip2, werdenInf],
  'Nebensatz|Präsens|Passiv': [objAsSubject, vonPhrase, partizip2, werdenInf, passiveModalPraesens],
  'Nebensatz|Präteritum|Passiv': [objAsSubject, vonPhrase, partizip2, werdenInf, passiveModalPraeteritum],
}

// ---------------------------------------------------------------------------
// Russian composition (approximate by design; good enough for "see the difference").

function ruAdjective(adjective: Adjective, gender: 'm' | 'f' | 'n', kase: 'nom' | 'acc'): string {
  return kase === 'acc' && gender === 'f' ? adjective.ru.fAcc : adjective.ru[gender]
}

/** Modal present: должен agrees in gender, могу/хочу conjugate by person. */
function ruModalPres(modal: Modal, person: Person, gender: RuGender): string {
  return modal.ru.presGender?.[gender] ?? modal.ru.pres[person]
}

const RU_WAS: Record<RuGender, string> = { m: 'был', f: 'была', n: 'было', pl: 'были' }
const RU_BE_FUTURE = ['буду', 'будешь', 'будет', 'будем', 'будете', 'будут']

/** Clause body without final punctuation or leading capital. */
function russianBody(c: Ctx, tense: Tense, voice: Voice): string {
  const { subject, verb, modal, object, adjective } = c
  const ruPerson = subject.ruPerson ?? subject.person
  // Russian negates with "не" before the (finite) verb, for nicht and kein alike.
  const ne = c.neg ? 'не ' : ''
  if (voice === 'Aktiv') {
    const subj = subject.ru
    // Russian mirrors the German Mittelfeld order: dative before an accusative
    // noun (открывает женщине дверь), after an accusative pronoun (открывает её женщине).
    const dat = c.recipient ? c.recipient.ru : ''
    const obj = (c.accPron
      ? [c.accPron.acc.ru, dat]
      : [dat, adjective ? ruAdjective(adjective, object.ruGender, 'acc') : '', object.ruAcc]
    )
      .filter(Boolean)
      .join(' ')
    if (modal) {
      const form =
        tense === 'Präteritum'
          ? modal.ru.past[subject.ruGender]
          : ruModalPres(modal, ruPerson, subject.ruGender)
      return `${subj} ${ne}${form} ${verb.ru.inf} ${obj}`
    }
    switch (tense) {
      case 'Präsens':
        return `${subj} ${ne}${verb.ru.pres[ruPerson]} ${obj}`
      case 'Präteritum':
      case 'Perfekt':
        return `${subj} ${ne}${verb.ru.past[subject.ruGender]} ${obj}`
      case 'Futur I':
        return `${subj} ${ne}${verb.ru.fut[ruPerson]} ${obj}`
    }
  }
  const objSubj = c.accPron
    ? c.accPron.ru
    : `${adjective ? ruAdjective(adjective, object.ruGender, 'nom') + ' ' : ''}${object.ru}`
  const person = c.accPron?.ruPerson ?? passivePerson(c)
  const gender = c.accPron?.ruGender ?? object.ruGender
  // A dative would be stilted in the Russian passive; «для + genitive» keeps
  // the beneficiary readable: открывается мужчиной для женщины.
  const agent = subject.ruInstr + (c.recipient ? ` ${c.recipient.ruFor}` : '')
  const part = verb.ru.passivPart[gender]
  if (modal) {
    // The modal agrees with the passive subject: дверь может/должна быть открыта.
    const form =
      tense === 'Präteritum'
        ? modal.ru.past[gender]
        : ruModalPres(modal, person, gender)
    return `${objSubj} ${ne}${form} быть ${part} ${agent}`
  }
  switch (tense) {
    case 'Präsens':
      return `${objSubj} ${ne}${verb.ru.passivPres[person]} ${agent}`
    case 'Präteritum':
    case 'Perfekt':
      return `${objSubj} ${ne}${RU_WAS[gender]} ${part} ${agent}`
    case 'Futur I':
      return `${objSubj} ${ne}${RU_BE_FUTURE[person]} ${part} ${agent}`
  }
}

// ---------------------------------------------------------------------------
// English composition. Deliberately more informative than Russian in places:
// Präteritum/Perfekt stay distinct (opened / has opened) and questions get
// their do-support (Does the man open …?).

function enObjPhrase(c: Ctx, kase: 'nom' | 'acc' = 'acc'): string {
  if (c.accPron) {
    // The existing third-person singular choices refer to the three object nouns.
    if (c.accPron.person === 2) return 'it'
    return kase === 'nom' ? c.accPron.en : c.accPron.enObject
  }
  const adjective = c.adjective?.en
  const first = adjective ?? c.object.en
  const article = c.indef ? (/^[aeiou]/.test(first) ? 'an' : 'a') : 'the'
  return [article, adjective, c.object.en].filter(Boolean).join(' ')
}

/** Präsens/Präteritum simple clause with do-support for negation and questions. */
function enSimple(
  subj: string,
  is3: boolean,
  verb: { base: string; s3: string; past: string },
  rest: string,
  past: boolean,
  not: boolean,
  question: boolean,
): string {
  if (question || not) {
    const doAux = past ? 'did' : is3 ? 'does' : 'do'
    return question
      ? `${doAux} ${subj}${not ? ' not' : ''} ${verb.base} ${rest}`
      : `${subj} ${doAux} not ${verb.base} ${rest}`
  }
  return `${subj} ${past ? verb.past : is3 ? verb.s3 : verb.base} ${rest}`
}

function enActive(c: Ctx, tense: Tense, question: boolean): string {
  const verb = c.verb.en
  const is3 = c.subject.person === 2
  const subj = c.subjIndef ? c.subject.enA ?? c.subject.en : c.subject.en
  // English renders the beneficiary as a for-phrase: opens the door for the woman.
  const obj = enObjPhrase(c) + (c.recipient ? ` ${c.recIndef ? c.recipient.enA : c.recipient.en}` : '')
  const not = c.neg
  const past = tense === 'Präteritum'
  if (c.modal) {
    const modal = c.modal.en
    if (modal.can) {
      const aux = past ? 'could' : 'can'
      if (question) return `${aux} ${subj}${not ? ' not' : ''} ${verb.base} ${obj}`
      return `${subj} ${not ? (past ? 'could not' : 'cannot') : aux} ${verb.base} ${obj}`
    }
    // Periphrastic modal (have to / want to) behaves like a simple verb.
    const composite = {
      base: `${modal.base} ${verb.base}`,
      s3: `${modal.s3} ${verb.base}`,
      past: `${modal.past} ${verb.base}`,
    }
    return enSimple(subj, is3, composite, obj, past, not, question)
  }
  switch (tense) {
    case 'Präsens':
    case 'Präteritum':
      return enSimple(subj, is3, verb, obj, past, not, question)
    case 'Perfekt': {
      const aux = is3 ? 'has' : 'have'
      return question
        ? `${aux} ${subj}${not ? ' not' : ''} ${verb.part} ${obj}`
        : `${subj} ${aux}${not ? ' not' : ''} ${verb.part} ${obj}`
    }
    case 'Futur I':
      return question
        ? `will ${subj}${not ? ' not' : ''} ${verb.base} ${obj}`
        : `${subj} will${not ? ' not' : ''} ${verb.base} ${obj}`
  }
}

function enPassive(c: Ctx, tense: Tense, question: boolean): string {
  const verb = c.verb.en
  const subj = enObjPhrase(c, 'nom')
  const is3 = passivePerson(c) === 2
  // The for-phrase precedes the by-agent: opened for the woman by the man.
  const by =
    (c.recipient ? `${c.recIndef ? c.recipient.enA : c.recipient.en} ` : '') +
    (c.subjIndef ? c.subject.enByA ?? c.subject.enBy : c.subject.enBy)
  const not = c.neg
  const past = tense === 'Präteritum'
  if (c.modal) {
    const modal = c.modal.en
    if (modal.can) {
      const aux = past ? 'could' : 'can'
      if (question) return `${aux} ${subj}${not ? ' not' : ''} be ${verb.part} ${by}`
      return `${subj} ${not ? (past ? 'could not' : 'cannot') : aux} be ${verb.part} ${by}`
    }
    const composite = { base: `${modal.base} be`, s3: `${modal.s3} be`, past: `${modal.past} be` }
    return enSimple(subj, is3, composite, `${verb.part} ${by}`, past, not, question)
  }
  switch (tense) {
    case 'Präsens':
    case 'Präteritum': {
      const be = past ? (is3 || subj === 'I' ? 'was' : 'were') : (is3 ? 'is' : subj === 'I' ? 'am' : 'are')
      return question
        ? `${be} ${subj}${not ? ' not' : ''} ${verb.part} ${by}`
        : `${subj} ${be}${not ? ' not' : ''} ${verb.part} ${by}`
    }
    case 'Perfekt': {
      const have = is3 ? 'has' : 'have'
      return question
        ? `${have} ${subj}${not ? ' not' : ''} been ${verb.part} ${by}`
        : `${subj} ${have}${not ? ' not' : ''} been ${verb.part} ${by}`
    }
    case 'Futur I':
      return question
        ? `will ${subj}${not ? ' not' : ''} be ${verb.part} ${by}`
        : `${subj} will${not ? ' not' : ''} be ${verb.part} ${by}`
  }
}

// ---------------------------------------------------------------------------
// Assembly

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function compose(sel: Selection): SentenceVariant {
  const { toggles } = sel
  const ctx: Ctx = {
    subject: toggles.person ? PERSONS[sel.indices[DIAL.person]] : SUBJECTS[sel.indices[DIAL.subject]],
    verb: VERBS[sel.indices[DIAL.verb]],
    modal: toggles.modal ? MODALS[sel.indices[DIAL.modal]] : null,
    object: OBJECTS[sel.indices[DIAL.object]],
    adjective: toggles.adjective && !toggles.objectPronoun ? ADJECTIVES[sel.indices[DIAL.adjective]] : null,
    // Like Subjekt/Person, the noun and pronoun sources share one UI slot.
    recipient: toggles.dative
      ? toggles.dativePronoun
        ? DAT_PRONOUNS[sel.indices[DIAL.datPronoun]]
        : RECIPIENTS[sel.indices[DIAL.recipient]]
      : null,
    accPron: toggles.objectPronoun ? ACC_PRONOUNS[sel.indices[DIAL.accPronoun]] : null,
    indef: toggles.indefinite,
    // Pronoun subjects carry no article, so the switch state is ignored while Person drives.
    subjIndef: toggles.subjectIndefinite && !toggles.person,
    recIndef: toggles.recipientIndefinite,
    neg: toggles.negation,
  }
  // Disabled dimensions pin to their first value even if the index is stale.
  const tense = TENSES[toggles.tenses ? sel.indices[DIAL.tense] : 0]
  const voice = VOICES[toggles.voice ? sel.indices[DIAL.voice] : 0]
  const clause = SATZARTEN[toggles.satzart ? sel.indices[DIAL.satzart] : 0]
  const satzart = clause.frame
  // Modal frames only exist for Präsens/Präteritum; the reducer keeps the
  // tense in range, this clamp is just a safety net for stale selections.
  const frame = ctx.modal
    ? MODAL_FRAMES[`${satzart}|${tense === 'Präsens' || tense === 'Präteritum' ? tense : 'Präsens'}|${voice}`]
    : FRAMES[`${satzart}|${tense}|${voice}`]
  const tokens = frame.flatMap((slot) => slot(ctx))
  const question = satzart === 'Frage'
  const en = voice === 'Aktiv' ? enActive(ctx, tense, question) : enPassive(ctx, tense, question)
  const ru = russianBody(ctx, tense, voice)
  if (clause.frame === 'Nebensatz') {
    return {
      de: [['…,', 'other'], [clause.de, 'other'], ...tokens],
      end: '.',
      ru: `…, ${clause.ru} ${ru}.`,
      en: `…, ${clause.en} ${en}.`,
    }
  }

  const end = question ? '?' : '.'
  tokens[0][0] = capitalize(tokens[0][0])
  return {
    de: tokens,
    end,
    ru: `${capitalize(ru)}${end}`,
    en: `${capitalize(en)}${end}`,
  }
}
