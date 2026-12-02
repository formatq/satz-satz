import type { Lang } from './types'

export interface ChangelogRelease {
  version: string
  date: string
  items: Record<Lang, string[]>
}

export const CHANGELOG: ChangelogRelease[] = [
  {
    version: '1.8.0',
    date: '2026-12-02',
    items: {
      en: [
        'Added an in-app Changelog dialog in the menu to browse release highlights.',
        'Added the current version number to the About dialog.',
      ],
      ru: [
        'В меню добавлено окно «История изменений» с обзором обновлений по версиям.',
        'В окне «О Satz-Satz» теперь отображается текущая версия приложения.',
      ],
    },
  },
  {
    version: '1.7.0',
    date: '2026-12-02',
    items: {
      en: [
        'Switching the interface language no longer replays the history typing animation.',
        'Toggling Tense, Voice, or Sentence type now updates the URL hash immediately.',
        'Pressing Escape closes open menus, the language picker, and dialogs; restored mobile pinch-to-zoom.',
      ],
      ru: [
        'Переключение языка интерфейса больше не запускает анимацию печати в истории заново.',
        'Переключение параметров «Время», «Залог» и «Тип предложения» сразу обновляет ссылку в адресной строке.',
        'Клавиша Escape теперь закрывает открытые меню, выбор языка и диалоги; на мобильных устройствах возвращено масштабирование щипком.',
      ],
    },
  },
  {
    version: '1.6.0',
    date: '2026-11-04',
    items: {
      en: [
        'Updated underlying runtime and build tooling for smoother performance and stability.',
      ],
      ru: [
        'Обновлена техническая платформа приложения для более быстрой и стабильной работы.',
      ],
    },
  },
  {
    version: '1.5.0',
    date: '2026-11-04',
    items: {
      en: [
        'Added a random sentence generator via the header dice button or the R key.',
        'Synced active selectors and options to the URL hash for sharing and reloading.',
      ],
      ru: [
        'Добавлен генератор случайных предложений: кнопка с кубиком в шапке или клавиша R.',
        'Выбранные параметры и опции теперь сохраняются в URL-хэш — ссылкой на любое предложение можно поделиться.',
      ],
    },
  },
  {
    version: '1.4.0',
    date: '2026-11-03',
    items: {
      en: [
        'Added keyboard shortcut keycaps 1–9 to selector headers.',
        'Refined spacing, typography, contrast, and icons across light and dark themes.',
      ],
      ru: [
        'В заголовках селекторов появились подсказки клавиш 1–9.',
        'Обновлены отступы, типографика, контрастность и иконки в светлой и тёмной темах.',
      ],
    },
  },
  {
    version: '1.3.0',
    date: '2026-07-13',
    items: {
      en: [
        'Added Dative as pronoun mode (mir, dir, ihm, ihr, uns, euch, ihnen) with automatic Mittelfeld pronoun order.',
        'Updated Accusative as pronoun to offer selectable pronouns (ihn, sie, es) with nominative agreement in Passiv.',
      ],
      ru: [
        'Добавлен режим «Датив — местоимение» (mir, dir, ihm, ihr, uns, euch, ihnen) с правильным порядком местоимений.',
        'Режим «Аккузатив — местоимение» обновлён: теперь можно выбирать местоимения (ihn, sie, es), а в пассиве они переходят в именительный падеж.',
      ],
    },
  },
  {
    version: '1.2.0',
    date: '2026-07-13',
    items: {
      en: [
        'Added independent der/ein article switches to the Subject, Accusative, and Dative selector headers.',
        'Renamed the object selectors to Accusative and Dative with hover explanations.',
      ],
      ru: [
        'В заголовках селекторов подлежащего, аккузатива и датива появились независимые переключатели артикля der/ein.',
        'Селекторы дополнений переименованы в «Аккузатив» и «Датив» с пояснениями при наведении.',
      ],
    },
  },
  {
    version: '1.1.0',
    date: '2026-07-13',
    items: {
      en: [
        'Added the Dative object dimension (der Frau, dem Kind, dem Mann, den Kindern) with automatic word order and translations.',
        'Expanded the selector grid and keyboard shortcuts to positions 1–9.',
      ],
      ru: [
        'Добавлен параметр «Дательное дополнение» (der Frau, dem Kind, dem Mann, den Kindern) с автоматическим порядком слов и переводами.',
        'Сетка селекторов и быстрые клавиши расширены до позиций 1–9.',
      ],
    },
  },
  {
    version: '1.0.0',
    date: '2026-07-12',
    items: {
      en: [
        'Initial release: interactive German sentence composer with progressive grammar dials, Russian and English translations, token-level change highlights, history feed, and light/dark themes.',
      ],
      ru: [
        'Первый релиз: интерактивный тренажёр немецких предложений с постепенным открытием грамматики, переводами на русский и английский, подсветкой изменений, историей и светлой/тёмной темами.',
      ],
    },
  },
]
