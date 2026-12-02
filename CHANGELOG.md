# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2026-12-02

### Added

- **A1**, **A2**, and **B1** presets apply groups of grammar settings. The level shows **Custom** when the current grammar settings differ from all three presets.
- The sentence type selector now offers `dass`, `wenn`, and `obwohl` alongside `weil`, with matching English and Russian translations.
- Optional **Case and verb colours** mark entire noun phrases by case and highlight verbs in both themes. A key explains the colours, and the preference is saved locally.
- A Docker build and `env/start.sh` for serving the production build locally.

### Changed

- Completed the personal pronouns for subjects, accusative objects, and dative objects. The selectors distinguish feminine singular `sie`, plural `sie`, and formal `Sie` where applicable. When an accusative pronoun becomes the subject in the passive, the verb agrees with it, as in `mich → ich werde` and `uns → wir werden`.

## [1.8.0] - 2026-12-02

### Added

- In-app user-facing **Changelog** dialog accessible from the hamburger menu footer (and linked from About), displaying localised English and Russian release notes in `src/lib/changelog.ts`.
- Version label in the **About** dialog, sourced from `package.json`.
- Two unit tests in `src/lib/changelog.test.ts` ensuring the in-app changelog stays aligned with the current version and provides non-empty EN/RU entries (109 total).

## [1.7.0] - 2026-12-02

### Changed

- Updated `IMPLEMENTATION-NOTES.md` and `SPEC-DE.md` to document URL hash sync, randomizer behaviour, `Escape` key handling, and history animation rules.
- Replaced remaining hardcoded CSS colours in `src/index.css` with theme variables (`--accent-ring`, `--toggle-knob-on`), refreshed stale comments, and cleaned up `vite.config.ts` test globs.

### Fixed

- Synced `window.location.hash` immediately when toggling dimensions (`Tense`, `Voice`, `Sentence type`) from a clean load.
- Assigned monotonic IDs to history entries (`HistoryEntry.id`) so list keys stay unique after hitting the 50-entry cap, and prevented UI language switches from replaying the typewriter animation.
- Added `Escape` dismissal for the About dialog, settings menu, and language picker; blocked background keyboard shortcuts while the About dialog is open; added `aria-expanded` attributes, `document.documentElement.lang` synchronization, guarded `localStorage` access, and restored mobile pinch-to-zoom.
- Added a unit test covering monotonic history IDs and the 50-entry cap (107 total).

## [1.6.0] - 2026-11-04

### Changed

- Upgraded core build and runtime toolchain: React 19 (`react`, `react-dom`, `@types/react`, `@types/react-dom`), TypeScript 7, Vite 8, Vitest 5, and `@vitejs/plugin-react` 6.

## [1.5.0] - 2026-11-04

### Added

- Random sentence generator: a die button in the header and the `R` key shortcut pick random available values across visible dials.
- URL state persistence and deep linking: the current dials and feature toggles encode into `window.location.hash`, enabling direct link sharing and restoring state on page load.
- Eight new unit tests covering deep linking, serialization roundtrips, and randomize actions (106 total).

## [1.4.0] - 2026-11-03

### Added

- Keyboard shortcut keycaps `1`–`9` and vector SVG icons (favicon, modal close).

### Changed

- UI craft overhaul: 4px spacing grid, system grotesk typography, sentence-case labels, WCAG AA contrast, and unified corner radii.

## [1.3.0] - 2026-07-13

### Added

- Dative pronoun mode: **Dativ als Pronomen** swaps the Dative column to the full personal paradigm `mir / dir / ihm / ihr / uns / euch / ihnen` (`Der Mann öffnet mir die Tür`). The menu entry is locked until the dative dimension is on and resets together with it.
- Pronoun word order falls out of the existing Mittelfeld rule: a pronoun precedes a noun phrase, and with two pronouns the accusative comes first (`öffnet sie mir`, `öffnet sie der Frau`, `öffnet mir die Tür`).

### Changed

- **Object pronoun** reworked into **Accusative as pronoun**: like *Subject as pronoun*, the toggle now swaps the Accusative column to selectable pronouns `ihn / sie / es` instead of deriving the pronoun from the chosen noun. In Passiv the pronoun takes the nominative (`Er wird vom Mann geöffnet`), and the Russian translation agrees in gender (`Он был открыт`).
- Six new unit tests (98 total).

## [1.2.0] - 2026-07-13

### Added

- der/ein article switches in the selector headers of the three noun phrases — Subject, Accusative, and Dative. Each phrase switches independently (`Ein Mann öffnet einer Frau eine Tür`), the plural takes the bare noun (`Kinder`, `von Kindern`), and the passive declines the indefinite agent (`von einem Mann`).
- The switch hides when the phrase carries no article: a pronoun subject or a pronoun object.
- English translations follow the switches (`A man opens a door for a woman`); Russian is unaffected.

### Changed

- Selector labels: **Object** → **Accusative** and **Dative object** → **Dative**, each with a full hover explanation (direct object *wen? was?* / recipient *wem?*).
- The global **Indefinite article** menu toggle is replaced by the accusative header switch; the object still defaults to the indefinite article.
- Seven new unit tests (92 total).

## [1.1.0] - 2026-07-13

### Added

- Dative object: a **Dativobjekt** toggle reveals a recipient selector (`der Frau`, `dem Kind`, `dem Mann`, `den Kindern`). The benefactive dative combines with every verb, object, tense, voice, and sentence type.
- Correct Mittelfeld word order: the dative precedes an accusative noun (`öffnet der Frau die Tür`) but follows an accusative pronoun (`öffnet sie der Frau`); in Passiv it precedes the `von` agent (`Die Tür wird der Frau vom Mann geöffnet`).
- Recipient translations: Russian dative in active clauses (`открывает женщине дверь`) and «для …» in passive ones; an English for-phrase (`opens the door for the woman`).
- Ten new unit tests (85 total).

### Changed

- The UI grows to nine stable positions: the dative object is position 5; Adjective, Tense, Voice, and Sentence type shift to 6–9, and keyboard shortcuts extend to `1`–`9`.

## [1.0.0] - 2026-07-12

### Added

- Interactive runtime composition of German sentences from morphology tables and declarative word-order frames.
- Eight stable learning positions for subject, verb, modal verb, object, adjective, tense, voice, and sentence type; the Subject position can switch to personal pronouns.
- Grammar controls for modal verbs, adjective agreement, four tenses, active/passive voice, questions, subordinate clauses, negation, indefinite articles, and object pronouns.
- Russian and English sentence translations, plus a matching localised interface and About panel.
- Token-level changed-word highlights, a deduplicated typewriter history, mouse-wheel and keyboard navigation, and fixed three-row selector windows.
- Responsive layouts for desktop and mobile, including a sticky mobile sentence block.
- Persisted light and dark themes.
- A 75-test suite covering grammar, reducer state, navigation, and token diffs.

### Changed

- Replaced the original four-dial, pregenerated-variant prototype with runtime sentence composition and progressive feature disclosure.
- Redesigned the interface around fixed-width selector blocks, stable 1–8 UI positions, and beginner-friendly English/Russian chrome.

[Unreleased]: https://github.com/formatq/satz-satz/compare/a5f5e50ed49b23af28d11e3384a657f623d83ca1...HEAD
[2.0.0]: https://github.com/formatq/satz-satz/compare/6d0e9db91c84a35b56c51a948015c59864121342...a5f5e50ed49b23af28d11e3384a657f623d83ca1
[1.8.0]: https://github.com/formatq/satz-satz/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/formatq/satz-satz/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/formatq/satz-satz/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/formatq/satz-satz/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/formatq/satz-satz/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/formatq/satz-satz/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/formatq/satz-satz/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/formatq/satz-satz/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/formatq/satz-satz/releases/tag/v1.0.0
