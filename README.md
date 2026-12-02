# [satz-satz](https://formatq.github.io/satz-satz) — German sentence modulator

An interactive German grammar trainer for English- and Russian-speaking beginners. Change one part of a German sentence and immediately see the grammatical ripples: articles agree, separable prefixes move, passive voice promotes the object, and subordinate clauses move the finite verb to the end.

The app starts with just **Subject · Verb · Object**. More grammar appears progressively from the hamburger menu, so learners can grow into the full trainer without meeting every concept at once.

![satz-satz screenshot](img.png)

## What it teaches

There are nine stable UI positions and keyboard shortcuts:

1. **Subject** — a noun subject (`der Mann`, `die Frau` …), or personal pronouns (`ich`, `du`, `er` …) when **Subject as pronoun** is enabled.
2. **Verb** — `öffnen`, `reparieren`, `aufmachen`, `zumachen`.
3. **Modal verb** — `können`, `müssen`, `wollen`.
4. **Accusative** — direct objects such as `die Tür`, `der Schrank`, and `das Fenster`. Enable **Accusative as pronoun** to choose a personal pronoun such as `mich`, `ihn`, or formal `Sie`.
5. **Dative** — `der Frau`, `dem Kind`, `dem Mann`, `den Kindern`, or pronouns (`mir`, `dir` …) when **Dative as pronoun** is enabled: a recipient that shows the accusative/dative contrast in one sentence (`Der Mann öffnet der Frau die Tür`).
6. **Adjective** — `alt`, `neu`, `kaputt`.
7. **Tense** — Präsens, Präteritum, Perfekt, Futur I.
8. **Voice** — Aktiv or Vorgangspassiv.
9. **Sentence type** — statement, question, or subordinate clause with `weil`, `dass`, `wenn`, or `obwohl`.

The selected values always form a grammatical sentence. With a modal verb, Perfekt and Futur I are unavailable on purpose: the app stops before double-infinitive constructions.

The Subject, Accusative, and Dative selectors each carry a small **der/ein** switch in their header: every noun phrase chooses its own definite or indefinite article (`Ein Mann öffnet einer Frau eine Tür`), with bare plurals (`Kinder`, `von Kindern`) and full declension in the passive (`von einem Mann`). The switch hides while the phrase is a pronoun.

The menu also offers negation, pronoun modes for the accusative and dative slots, light/dark themes, an About panel with the current version, and an in-app Changelog. An accusative pronoun locks the adjective because a pronoun cannot take one; with two pronouns the accusative precedes the dative (`Der Mann öffnet sie mir`).

Choose **A1**, **A2**, or **B1** under **Level** to apply a set of grammar settings. The level shows **Custom** when the current grammar settings differ from all three presets. Enable **Case and verb colours** under **Appearance** to mark noun phrases and verbs. The key below the translation labels each colour.

## Interface and controls

- Click a value to select it. Scroll over a selector, or use `↑` / `↓`, to step through values without wrapping.
- `←` / `→` move the active selector, skipping hidden dimensions. `1`–`9` jump to the corresponding visible logical position.
- Press `R` or click the dice button to generate a random sentence from enabled dimensions.
- A selector normally shows a three-value sliding window; **show all** expands it when needed.
- A token-level diff highlights exactly the German words changed by the latest action. The history keeps the latest 50 distinct consecutive sentences and types the newest entry.
- The top-right `DE → EN/RU` picker changes both the translations and the interface copy. Its choice is saved in `localStorage` (`satz-satz-lang`).
- The theme picker in the menu saves `satz-satz-theme`; the system colour preference is used until a choice is saved.
- Active selections and feature toggles sync to the URL hash, allowing direct sharing of any grammatical variation.

On wide screens up to eight 148 px selector blocks fit in one row. The layout changes to four columns at 1370 px, three at 700 px, and two at 500 px. On mobile the sentence stays sticky below the fixed corner controls while the page scrolls.

## Development

```sh
npm install
npm run dev
npm test
npm run build
```

Sentences are composed at runtime by `src/de/grammar.ts` from hand-encoded morphology tables and declarative word-order frames. No variant JSON is fetched or generated at runtime, and there are no network requests after page load.

## Release notes

See [CHANGELOG.md](CHANGELOG.md) for notable changes.

## Deploy

Pushes to `main` deploy to GitHub Pages via `.github/workflows/deploy.yml`. The workflow builds with `/satz-satz/` base path; local development stays at `/`.

Sibling of [words-words](https://github.com/formatq/words-words), an English phrasal-verb trainer.
