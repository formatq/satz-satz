import { useEffect, useReducer, useState, type CSSProperties } from 'react'
import { version as APP_VERSION } from '../package.json'
import { HistoryFeed } from './components/HistoryFeed'
import { Selector } from './components/Selector'
import { Sentence } from './components/Sentence'
import {
  activePreset,
  compose,
  DIAL,
  dialHints,
  DIALS,
  initialSelection,
  isDialDisabled,
  isToggleLocked,
  isValueAvailable,
  MENU_TOGGLES,
  PRESET_IDS,
} from './de/grammar'
import { CHANGELOG } from './lib/changelog'
import { makeInitialState, reduce, type AppState } from './lib/reducer'
import type { GrammaticalCase, Lang, PresetChoice, Toggles } from './lib/types'
import { decodeSelectionFromHash, encodeSelectionToHash } from './lib/url'

const LANG_KEY = 'satz-satz-lang'
const THEME_KEY = 'satz-satz-theme'
const GRAMMAR_COLOURS_KEY = 'satz-satz-grammar-colours'
const INITIAL_HASH = encodeSelectionToHash(initialSelection())

type Theme = 'dark' | 'light'
type Modal = 'about' | 'changelog' | null

const LANGS: { id: Lang; label: string }[] = [
  { id: 'ru', label: 'Русский' },
  { id: 'en', label: 'English' },
]

const UI: Record<Lang, {
  dials: Record<'subject' | 'verb' | 'modal' | 'object' | 'recipient' | 'adjective' | 'tense' | 'voice' | 'satzart', string>
  /** Full hover explanations for the short case labels. */
  dialTitles: { object: string; recipient: string }
  articleTitle: string
  presets: string
  presetLabels: Record<PresetChoice, string>
  presetAria: string
  toggles: Record<keyof Toggles, string>
  dimensions: string
  options: string
  appearance: string
  grammarColours: string
  grammarKey: Record<GrammaticalCase | 'verb', string>
  light: string
  dark: string
  aboutButton: string
  aboutKicker: string
  aboutTitle: string
  about: string[]
  versionLabel: (version: string) => string
  changelogButton: string
  changelogKicker: string
  changelogTitle: string
  history: string
  showAll: (count: number) => string
  less: string
  settingsAria: string
  languageAria: string
  themeAria: string
  closeAria: string
  randomTitle: string
  randomAria: string
}> = {
  en: {
    dials: { subject: 'Subject', verb: 'Verb', modal: 'Modal verb', object: 'Accusative', recipient: 'Dative', adjective: 'Adjective', tense: 'Tense', voice: 'Voice', satzart: 'Sentence type' },
    dialTitles: { object: 'Accusative object — the direct object (wen? was?)', recipient: 'Dative object — the recipient (wem?)' },
    articleTitle: 'Definite (der) or indefinite (ein) article',
    presets: 'Level',
    presetLabels: { a1: 'A1', a2: 'A2', b1: 'B1', custom: 'Custom' },
    presetAria: 'Grammar level',
    toggles: { person: 'Subject as pronoun', modal: 'Modal verb', dative: 'Dative object', adjective: 'Adjective', tenses: 'Tense', voice: 'Voice', satzart: 'Sentence type', indefinite: 'Indefinite article', subjectIndefinite: 'Indefinite subject article', recipientIndefinite: 'Indefinite dative article', negation: 'Negation', objectPronoun: 'Accusative as pronoun', dativePronoun: 'Dative as pronoun' },
    dimensions: 'Dimensions', options: 'Options', appearance: 'Appearance', light: 'Light', dark: 'Dark',
    grammarColours: 'Case and verb colours',
    grammarKey: { nom: 'Nominative', acc: 'Accusative', dat: 'Dative', verb: 'Verb' },
    aboutButton: 'About Satz-Satz', aboutKicker: 'About the project', aboutTitle: 'Satz-Satz',
    about: [
      'An interactive trainer for German sentence grammar. Instead of memorising rules first, change one part of a sentence and instantly see what else changes.',
      'The selectors control the subject, verb, object, tense, active and passive voice, and more. Highlighted words show the grammatical effect of every change.',
      'Use the mouse, mouse wheel, or keyboard: ← → changes a dimension, ↑ ↓ changes a value, 1–9 jumps directly, and R picks a random sentence.',
    ],
    versionLabel: (version) => `Version ${version}`,
    changelogButton: 'Changelog',
    changelogKicker: 'Release notes',
    changelogTitle: 'Changelog',
    history: 'History', showAll: (count) => `show all ${count}`, less: 'show less', settingsAria: 'Settings', languageAria: 'Translation language', themeAria: 'Colour theme', closeAria: 'Close',
    randomTitle: 'Random sentence (R)', randomAria: 'Random sentence',
  },
  ru: {
    dials: { subject: 'Подлежащее', verb: 'Глагол', modal: 'Модальный глагол', object: 'Аккузатив', recipient: 'Датив', adjective: 'Прилагательное', tense: 'Время', voice: 'Залог', satzart: 'Тип предложения' },
    dialTitles: { object: 'Дополнение в аккузативе — прямое дополнение (wen? was?)', recipient: 'Дополнение в дативе — получатель (wem?)' },
    articleTitle: 'Определённый (der) или неопределённый (ein) артикль',
    presets: 'Уровень',
    presetLabels: { a1: 'A1', a2: 'A2', b1: 'B1', custom: 'Свой' },
    presetAria: 'Уровень грамматики',
    toggles: { person: 'Подлежащее — местоимение', modal: 'Модальный глагол', dative: 'Дательное дополнение', adjective: 'Прилагательное', tenses: 'Время', voice: 'Залог', satzart: 'Тип предложения', indefinite: 'Неопределённый артикль', subjectIndefinite: 'Неопределённый артикль подлежащего', recipientIndefinite: 'Неопределённый артикль датива', negation: 'Отрицание', objectPronoun: 'Аккузатив — местоимение', dativePronoun: 'Датив — местоимение' },
    dimensions: 'Параметры', options: 'Опции', appearance: 'Оформление', light: 'Светлая', dark: 'Тёмная',
    grammarColours: 'Цвета падежей и глаголов',
    grammarKey: { nom: 'Номинатив', acc: 'Аккузатив', dat: 'Датив', verb: 'Глагол' },
    aboutButton: 'О Satz-Satz', aboutKicker: 'О проекте', aboutTitle: 'Satz-Satz',
    about: [
      'Интерактивный тренажёр грамматики немецких предложений. Вместо того чтобы сначала запоминать правила, измените одну часть предложения и сразу увидите, что меняется вместе с ней.',
      'Селекторы управляют подлежащим, глаголом, дополнением, временем, активным и пассивным залогом и другими частями. Выделенные слова показывают грамматический результат каждого изменения.',
      'Используйте мышь, колёсико или клавиатуру: ← → меняют параметр, ↑ ↓ — значение, 1–9 сразу выбирают нужный блок, а R создаёт случайное предложение.',
    ],
    versionLabel: (version) => `Версия ${version}`,
    changelogButton: 'История изменений',
    changelogKicker: 'Обновления',
    changelogTitle: 'История изменений',
    history: 'История', showAll: (count) => `показать все (${count})`, less: 'свернуть', settingsAria: 'Настройки', languageAria: 'Язык перевода', themeAria: 'Цветовая тема', closeAria: 'Закрыть',
    randomTitle: 'Случайное предложение (R)', randomAria: 'Случайное предложение',
  },
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

function initialLang(): Lang {
  const saved = readStorage(LANG_KEY)
  if (saved === 'ru' || saved === 'en') return saved
  return navigator.language.startsWith('ru') ? 'ru' : 'en'
}

function initialTheme(): Theme {
  const saved = readStorage(THEME_KEY)
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function initAppState(): AppState {
  if (typeof window !== 'undefined') {
    const fromUrl = decodeSelectionFromHash(window.location.hash)
    if (fromUrl) return makeInitialState(fromUrl)
  }
  return makeInitialState()
}

export default function App() {
  const [state, dispatch] = useReducer(reduce, undefined, initAppState)
  const [menuOpen, setMenuOpen] = useState(false)
  const [lang, setLang] = useState<Lang>(initialLang)
  const [langOpen, setLangOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [grammarColours, setGrammarColours] = useState(() => readStorage(GRAMMAR_COLOURS_KEY) === 'true')
  const [modal, setModal] = useState<Modal>(null)
  const ui = UI[lang]

  const chooseLang = (next: Lang) => {
    setLang(next)
    writeStorage(LANG_KEY, next)
    setLangOpen(false)
  }

  const chooseTheme = (next: Theme) => {
    setTheme(next)
    writeStorage(THEME_KEY, next)
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const { toggles } = state.selection
  const preset = activePreset(toggles)
  // Person and Subjekt are two ways to fill the same grammatical slot. The
  // UI deliberately gives that slot one permanent home and one shortcut.
  // Noun-phrase slots carry a der/ein switch; it hides when the phrase has no
  // article (pronoun subject, pronoun object).
  const articleFor = (key: keyof Toggles, hidden: boolean) =>
    hidden
      ? undefined
      : {
          indefinite: toggles[key],
          onToggle: () => dispatch({ type: 'toggle', key }),
          title: ui.articleTitle,
        }
  interface DialSlot {
    key: string
    number: number
    dial: number
    label: string
    title?: string
    article?: ReturnType<typeof articleFor>
  }
  const dialSlots: DialSlot[] = [
    { key: 'subject', number: 1, dial: toggles.person ? DIAL.person : DIAL.subject, label: ui.dials.subject, article: articleFor('subjectIndefinite', toggles.person) },
    { key: 'verb', number: 2, dial: DIAL.verb, label: ui.dials.verb },
    { key: 'modal', number: 3, dial: DIAL.modal, label: ui.dials.modal },
    { key: 'object', number: 4, dial: toggles.objectPronoun ? DIAL.accPronoun : DIAL.object, label: ui.dials.object, title: ui.dialTitles.object, article: articleFor('indefinite', toggles.objectPronoun) },
    { key: 'recipient', number: 5, dial: toggles.dativePronoun ? DIAL.datPronoun : DIAL.recipient, label: ui.dials.recipient, title: ui.dialTitles.recipient, article: articleFor('recipientIndefinite', toggles.dativePronoun) },
    { key: 'adjective', number: 6, dial: DIAL.adjective, label: ui.dials.adjective },
    { key: 'tense', number: 7, dial: DIAL.tense, label: ui.dials.tense },
    { key: 'voice', number: 8, dial: DIAL.voice, label: ui.dials.voice },
    { key: 'satzart', number: 9, dial: DIAL.satzart, label: ui.dials.satzart },
  ].filter(({ dial }) => !isDialDisabled(dial, toggles))
  const dialSlotsSignature = dialSlots.map(({ number, dial }) => `${number}:${dial}`).join(',')

  useEffect(() => {
    const hash = encodeSelectionToHash(state.selection)
    if (state.generation > 0 || window.location.hash || hash !== INITIAL_HASH) {
      if (window.location.hash !== hash) {
        window.history.replaceState(null, '', hash)
      }
    }
  }, [state.selection, state.generation])

  useEffect(() => {
    const onHashChange = () => {
      const fromUrl = decodeSelectionFromHash(window.location.hash)
      if (fromUrl) {
        dispatch({ type: 'set-selection', selection: fromUrl })
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === 'Escape') {
        if (modal) {
          setModal(null)
          event.preventDefault()
        } else if (menuOpen) {
          setMenuOpen(false)
          event.preventDefault()
        } else if (langOpen) {
          setLangOpen(false)
          event.preventDefault()
        }
        return
      }
      if (modal) return
      switch (event.key) {
        case 'ArrowLeft':
          dispatch({ type: 'move-active', direction: -1 })
          break
        case 'ArrowRight':
          dispatch({ type: 'move-active', direction: 1 })
          break
        case 'ArrowUp':
          dispatch({ type: 'spin', dial: 'active', direction: -1 })
          break
        case 'ArrowDown':
          dispatch({ type: 'spin', dial: 'active', direction: 1 })
          break
        case 'r':
        case 'R':
          dispatch({ type: 'randomize' })
          break
        default: {
          if (event.key >= '1' && event.key <= '9') {
            const slot = dialSlots.find(({ number }) => number === Number(event.key))
            if (slot) {
              dispatch({ type: 'activate', dial: slot.dial })
            }
          }
          return
        }
      }
      event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dialSlotsSignature, modal, menuOpen, langOpen])

  const variant = compose(state.selection)
  const visibleDialCount = dialSlots.length
  const dialGridStyle = {
    '--dial-columns': String(Math.min(visibleDialCount, 8)),
    '--dial-columns-mid': String(Math.min(visibleDialCount, 4)),
    '--dial-columns-mobile-wide': String(Math.min(visibleDialCount, 3)),
    '--dial-columns-small': String(Math.min(visibleDialCount, 2)),
  } as CSSProperties
  const dimensionToggles = MENU_TOGGLES.slice(0, 7)
  const optionToggles = MENU_TOGGLES.slice(7)

  const renderToggle = ({ key }: (typeof MENU_TOGGLES)[number]) => (
    <label key={key} className="menu-toggle">
      <span>{ui.toggles[key]}</span>
      <input
        type="checkbox"
        checked={toggles[key]}
        disabled={isToggleLocked(key, toggles)}
        onChange={() => dispatch({ type: 'toggle', key })}
      />
      <span className="toggle-track" aria-hidden="true"><span /></span>
    </label>
  )

  return (
    <main className="app">
      <Sentence
        tokens={variant.de}
        changed={state.changed}
        generation={state.generation}
        end={variant.end}
        translation={variant[lang]}
        lang={lang}
        grammarKey={grammarColours ? ui.grammarKey : undefined}
      />
      <div className="selectors" style={dialGridStyle}>
        {dialSlots.map(({ key, number, dial: dialIndex, label, title, article }) => {
          const dial = DIALS[dialIndex]
          return (
            <Selector
              key={key}
              label={label}
              labelTitle={title}
              article={article}
              values={dial.values}
              hints={dialHints(dialIndex, lang)}
              index={state.selection.indices[dialIndex]}
              active={state.active === dialIndex}
              available={dial.values.map((_, valueIndex) => isValueAvailable(dialIndex, valueIndex, toggles))}
              onSelect={(index) => dispatch({ type: 'select', dial: dialIndex, index })}
              onSpin={(direction) => dispatch({ type: 'spin', dial: dialIndex, direction })}
              onActivate={() => dispatch({ type: 'activate', dial: dialIndex })}
              dialNumber={number}
              showAllLabel={ui.showAll}
              lessLabel={ui.less}
            />
          )
        })}
      </div>
      <HistoryFeed entries={state.history} lang={lang} title={ui.history} />
      {/* All configuration lives here: hidden dials and features are opened
          up one by one, so the first impression stays simple. */}
      <div className="settings">
        <button
          type="button"
          className="settings-button menu-button"
          aria-label={ui.settingsAria}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <button
          type="button"
          className="settings-button random-button"
          aria-label={ui.randomAria}
          title={ui.randomTitle}
          onClick={() => dispatch({ type: 'randomize' })}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2.5" y="2.5" width="13" height="13" rx="2.5" />
            <circle cx="6" cy="6" r="0.8" fill="currentColor" stroke="none" />
            <circle cx="12" cy="6" r="0.8" fill="currentColor" stroke="none" />
            <circle cx="9" cy="9" r="0.8" fill="currentColor" stroke="none" />
            <circle cx="6" cy="12" r="0.8" fill="currentColor" stroke="none" />
            <circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none" />
          </svg>
        </button>
        {menuOpen && (
          <>
            <div className="settings-backdrop" onClick={() => setMenuOpen(false)} />
            <div className="settings-menu feature-menu">
              <div className="menu-group">
                <div className="menu-group-title">{ui.presets}</div>
                <div className="preset-choice" role="group" aria-label={ui.presetAria}>
                  {PRESET_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={preset === id ? 'theme-current' : ''}
                      aria-pressed={preset === id}
                      onClick={() => dispatch({ type: 'preset', id })}
                    >
                      {ui.presetLabels[id]}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={preset === 'custom' ? 'theme-current' : ''}
                    aria-pressed={preset === 'custom'}
                    disabled={preset !== 'custom'}
                  >
                    {ui.presetLabels.custom}
                  </button>
                </div>
              </div>
              <div className="menu-group">
                <div className="menu-group-title">{ui.dimensions}</div>
                {dimensionToggles.map(renderToggle)}
              </div>
              <div className="menu-group">
                <div className="menu-group-title">{ui.options}</div>
                {optionToggles.map(renderToggle)}
              </div>
              <div className="menu-group">
                <div className="menu-group-title">{ui.appearance}</div>
                <div className="theme-choice" role="group" aria-label={ui.themeAria}>
                  <button
                    type="button"
                    className={theme === 'light' ? 'theme-current' : ''}
                    aria-pressed={theme === 'light'}
                    onClick={() => chooseTheme('light')}
                  >
                    {ui.light}
                  </button>
                  <button
                    type="button"
                    className={theme === 'dark' ? 'theme-current' : ''}
                    aria-pressed={theme === 'dark'}
                    onClick={() => chooseTheme('dark')}
                  >
                    {ui.dark}
                  </button>
                </div>
                <label className="menu-toggle">
                  <span>{ui.grammarColours}</span>
                  <input
                    type="checkbox"
                    checked={grammarColours}
                    onChange={(event) => {
                      const enabled = event.currentTarget.checked
                      setGrammarColours(enabled)
                      writeStorage(GRAMMAR_COLOURS_KEY, String(enabled))
                    }}
                  />
                  <span className="toggle-track" aria-hidden="true"><span /></span>
                </label>
              </div>
              <div className="menu-footer">
                <button
                  type="button"
                  className="menu-footer-button"
                  onClick={() => {
                    setMenuOpen(false)
                    setModal('about')
                  }}
                >
                  {ui.aboutButton}
                </button>
                <button
                  type="button"
                  className="menu-footer-button"
                  onClick={() => {
                    setMenuOpen(false)
                    setModal('changelog')
                  }}
                >
                  {ui.changelogButton}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {modal === 'about' && (
        <div className="about-layer" role="presentation">
          <div className="about-backdrop" onClick={() => setModal(null)} />
          <section className="about-dialog" role="dialog" aria-modal="true" aria-labelledby="about-title">
            <button type="button" className="about-close" aria-label={ui.closeAria} autoFocus onClick={() => setModal(null)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M1 1l12 12M13 1L1 13" />
              </svg>
            </button>
            <div className="about-kicker">{ui.aboutKicker}</div>
            <h2 id="about-title">{ui.aboutTitle}</h2>
            <p>{ui.about[0]}</p>
            <p>{ui.about[1]}</p>
            <p className="about-note">{ui.about[2]}</p>
            <div className="about-footer">
              <span className="about-version">{ui.versionLabel(APP_VERSION)}</span>
              <button
                type="button"
                className="about-changelog-link"
                onClick={() => setModal('changelog')}
              >
                {ui.changelogButton}
              </button>
            </div>
          </section>
        </div>
      )}
      {modal === 'changelog' && (
        <div className="about-layer" role="presentation">
          <div className="about-backdrop" onClick={() => setModal(null)} />
          <section className="about-dialog changelog-dialog" role="dialog" aria-modal="true" aria-labelledby="changelog-title">
            <button type="button" className="about-close" aria-label={ui.closeAria} autoFocus onClick={() => setModal(null)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M1 1l12 12M13 1L1 13" />
              </svg>
            </button>
            <div className="about-kicker">{ui.changelogKicker}</div>
            <h2 id="changelog-title">{ui.changelogTitle}</h2>
            <div className="changelog-list">
              {CHANGELOG.map((release) => (
                <article key={release.version} className="changelog-release">
                  <header className="changelog-release-head">
                    <span className="changelog-version">v{release.version}</span>
                    <time className="changelog-date" dateTime={release.date}>{release.date}</time>
                  </header>
                  <ul className="changelog-items">
                    {release.items[lang].map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
      {/* Translation language, top-right. */}
      <div className="lang">
        <button
          type="button"
          className="settings-button"
          aria-label={ui.languageAria}
          aria-expanded={langOpen}
          onClick={() => setLangOpen((open) => !open)}
        >
          DE → {lang.toUpperCase()}
        </button>
        {langOpen && (
          <>
            <div className="settings-backdrop" onClick={() => setLangOpen(false)} />
            <div className="settings-menu lang-menu">
              {LANGS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className={`lang-option${id === lang ? ' lang-current' : ''}`}
                  onClick={() => chooseLang(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
