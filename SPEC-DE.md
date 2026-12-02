# satz-satz — German sentence modulator

> Release specification. `IMPLEMENTATION-NOTES.md` describes the code-level decisions.

## Purpose

satz-satz is a grammar trainer for English- and Russian-speaking beginners of German. It makes grammatical dependency visible: selecting a different value recomposes one complete German sentence and briefly highlights the words that changed.

The app favours experimentation over rule memorisation. A learner can see articles agree with nouns, separable prefixes split and rejoin, the passive object become the subject, and the finite verb move to the end of a subordinate clause.

The first screen deliberately contains only Subject, Verb, and Object. The rest of the grammar is disclosed one concept at a time through the hamburger menu.

## Grammar model

The UI has nine stable numbered positions. A hidden optional position retains its number, and noun/pronoun sources share one position — there is never a separate pronoun column.

1. **Subject** — `der Mann`, `die Frau`, `das Kind`, `die Kinder`; with **Subject as pronoun**, the same slot instead contains `ich`, `du`, `er`, `sie` (she), `es`, `wir`, `ihr`, `sie` (they), `Sie` (formal).
2. **Verb** — `öffnen`, `reparieren`, `aufmachen`, `zumachen`.
3. **Modal verb** — `können`, `müssen`, `wollen`.
4. **Accusative** (the direct object) — `die Tür`, `der Schrank`, `das Fenster`. With **Accusative as pronoun**, the same slot contains `ihn`, `sie` (feminine singular), `es`, `mich`, `dich`, `uns`, `euch`, `sie` (plural), and `Sie` (formal). The short case label carries a full hover explanation.
5. **Dative** — `der Frau`, `dem Kind`, `dem Mann`, `den Kindern`. With **Dative as pronoun**, the same slot contains `mir`, `dir`, `ihm` (masculine), `ihr`, `uns`, `euch`, `ihnen`, `ihm` (neuter), and `Ihnen` (formal). The dative marks the beneficiary. Its nouns repeat the Subject dial so the learner sees the same words change case.
6. **Adjective** — `alt`, `neu`, `kaputt`.
7. **Tense** — Präsens, Präteritum, Perfekt, Futur I.
8. **Voice** — Aktiv and Vorgangspassiv.
9. **Sentence type** — Hauptsatz, Frage, or a subordinate clause starting with `weil`, `dass`, `wenn`, or `obwohl`.

All enabled combinations compose to a valid sentence. Modal verbs restrict tense to Präsens and Präteritum, intentionally avoiding double infinitives such as `hat aufmachen können`.

Each of the three noun phrases — Subject, Accusative, Dative — has a **der/ein switch** to the right of its selector label, choosing the definite or indefinite article independently per phrase. The plural takes the bare noun (`Kinder öffnen …`, `von Kindern`, `Kindern`). The switch hides when the phrase carries no article (pronoun subject, pronoun object). The accusative object defaults to the indefinite article; the other two default to definite.

### Example ripples

| Change | Sentence |
|---|---|
| baseline | Der Mann **öffnet** eine Tür. |
| Verb → aufmachen | Der Mann **macht** eine Tür **auf**. |
| Tense → Perfekt | Der Mann **hat** eine Tür **aufgemacht**. |
| Voice → Passiv | **Eine Tür wird vom Mann aufgemacht.** |
| Subject → die Kinder in Passiv | Eine Tür wird **von den Kindern** aufgemacht. |
| Tense → Perfekt in Passiv | Eine Tür **ist** von den Kindern aufgemacht **worden**. |
| Sentence type → weil | …, weil die Kinder eine Tür **aufmachen**. |
| Sentence type → obwohl with müssen | …, obwohl der Mann die Tür **aufmachen muss**. |
| Negation with an indefinite object | Der Mann öffnet **keine** Tür. |
| Modal verb → müssen | Der Mann **muss** eine Tür **öffnen**. |
| Dative object → dem Kind | Der Mann öffnet **dem Kind** eine Tür. |
| Object pronoun with a dative object | Der Mann öffnet **sie dem Kind**. |
| Subject article → ein | **Ein** Mann öffnet eine Tür. |
| Plural subject with ein | **Kinder** öffnen eine Tür. |
| Accusative and dative pronouns | Der Mann öffnet **sie mir**. |

## Menu features

All configuration is in the top-left hamburger menu.

- **Level presets** apply a named combination of menu settings. **A1** enables subject pronouns and sentence types. **A2** adds dative, adjective, and tense. **B1** adds passive voice. The level shows **Custom** when the current grammar settings differ from all three presets.
- **Subject as pronoun**, Modal verb, Dative object, Adjective, Tense, Voice, and Sentence type reveal their corresponding selector.
- **Dative object** adds a recipient in the Mittelfeld: before an accusative noun, after an accusative pronoun, and before the `von` agent in Passiv. Translations render it as a Russian dative (active) or «для …» (passive) and as an English for-phrase.
- Articles are not in the menu: each noun phrase has its own der/ein switch in the selector header. The accusative switch drives adjective endings (weak after der-words, mixed after ein-words) and negation (`kein-` for an indefinite object, `nicht` otherwise).
- **Negation** uses `nicht` after the object or agent phrase, but uses `kein-` for an indefinite object.
- **Accusative as pronoun** swaps the Accusative column to personal pronouns, locks Adjective, and hides the accusative article switch. In Passiv, the pronoun takes its nominative form and drives verb agreement, as in `mich → ich werde` and `uns → wir werden`.
- **Dative as pronoun** swaps the Dative column to personal pronouns and hides the dative article switch. The entry is locked until Dative object is on and resets together with it. A pronoun precedes a noun phrase, and the accusative pronoun precedes the dative one (`öffnet sie mir`).
- **Appearance** switches between light and dark themes and offers optional case and verb colours. The key below the translation labels the nominative, accusative, dative, and verb marks in the selected interface language. In Passiv, the promoted object is marked nominative.
- **About** explains the trainer in the selected interface language and displays the current app version.
- **Changelog** shows user-facing release notes per version in the selected interface language, opened from the menu or from About.

Turning a dimension off resets its value to the default. Values made unavailable by another choice snap to the first allowed value.

## Interaction and layout

- Click a value to choose it. Wheel movement over a selector is accumulated in ~40 px steps.
- `←` / `→` move the active visible selector cyclically; `↑` / `↓` step values without wrapping; `1`–`9` select the associated logical UI position when it is visible; `Escape` closes an open menu, language picker, About dialog, or Changelog dialog.
- `R` or the dice button randomises enabled visible selectors.
- State syncs to `window.location.hash` and restores automatically on page load.
- Every selector is 148 px wide. It displays a three-row sliding window by default; **show all** expands the complete list.
- The sentence has a fading, token-level diff highlight. The newest history entry types at 18 ms per character; consecutive duplicates are dropped and history is capped at 50.
- On desktop, sentence, selectors, and fixed corner controls remain in place while the history scrolls internally.
- The grid displays at most eight columns on wide desktop. At viewport widths of 1370 px, 700 px, and 500 px, the selector grid uses at most four, three, and two columns respectively. At 700 px and below, the page scrolls and the sentence becomes sticky below the fixed controls.

## Languages, themes, and About

The top-right picker selects English or Russian. It controls the translation line, history translations, interface labels, menu copy, selector expansion labels, About content, and Changelog entries. The choice persists as `satz-satz-lang`; Russian is the default only for Russian browser locales, otherwise English is used.

Both translations are composed from the same morphology tables as the German sentence. They are intended as meaning anchors, not as exhaustive grammar instruction.

The menu theme choice persists as `satz-satz-theme`. Before a choice is saved, the app uses the operating system colour preference.

Case and verb colours are off by default. The preference persists as `satz-satz-grammar-colours` independently of grammar presets and shared sentence links.

## Engine

There is no pregenerated variant data. `src/de/grammar.ts` composes sentences from small morphology tables and declarative word-order frames. It returns role-tagged German tokens plus Russian and English translations. `useReducer` manages value indices, feature toggles, active selector, diff generation, and history.

The internal grammar model retains separate noun and pronoun data sources for Subject, Accusative, and Dative, but `App.tsx` collapses each pair into a shared UI slot (positions 1, 4, and 5). This preserves complete morphology data without inflating the interface beyond the nine stable positions.

## Acceptance criteria

- A fresh load shows a grammatical Präsens sentence with an indefinite object article and only Subject, Verb, and Accusative selectors.
- All German grammar combinations produced by enabled controls are valid; Passiv Perfekt uses `worden`, and adjective/article/pronoun agreement is correct.
- Changing a value highlights the changed German tokens without blocking further input.
- Language and theme selections persist across reloads; English and Russian localise the surrounding interface, About content, and Changelog.
- Keyboard, click, and wheel controls work with the stable 1–9 UI positions.
- `R` and dice button roll random valid combinations among enabled dials.
- Active dial indices and feature toggles persist in `window.location.hash` and restore on reload or hash change.
- The responsive selector grid and sticky sentence do not let corner controls cover sentence text.
- The app makes no network requests after it loads, builds successfully, and has passing unit tests.

## Future ideas

- Audio via Web Speech API.
- Quiz mode and spaced repetition.
- PWA support.
- More sentence templates and vocabulary.
