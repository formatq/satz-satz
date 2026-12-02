import type { GrammaticalCase, Lang, Token } from '../lib/types'

interface SentenceProps {
  tokens: Token[]
  changed: boolean[]
  /** Bumps on every variant change; remounts changed tokens to replay the fade. */
  generation: number
  /** End mark: '.' or '?'. */
  end: string
  translation: string
  lang: Lang
  grammarKey?: Record<GrammaticalCase | 'verb', string>
}

/**
 * The sentence, rendered token by token. Changed tokens get a background that
 * fades over 400 ms; the fade is replayed by remounting via a
 * generation-scoped key, so fresh input interrupts it cleanly.
 */
export function Sentence({ tokens, changed, generation, end, translation, lang, grammarKey }: SentenceProps) {
  return (
    <div className="sentence-block">
      <p className="sentence" lang="de">
        {tokens.map(([text, role, grammaticalCase], i) => {
          const mark = grammaticalCase ?? (role === 'verb' || role === 'aux' || role === 'prefix' ? 'verb' : undefined)
          return (
            <span key={changed[i] ? `g${generation}-${i}` : `t-${i}`}>
              <span className={`token role-${role}${grammarKey && mark ? ` grammar-mark grammar-${mark}` : ''}${changed[i] ? ' token-changed' : ''}`}>{text}</span>
              {i < tokens.length - 1 ? ' ' : end}
            </span>
          )
        })}
      </p>
      <p className="translation" lang={lang}>
        {translation}
      </p>
      {grammarKey && (
        <ul className="grammar-key" role="list" lang={lang}>
          {Object.entries(grammarKey).map(([mark, label]) => (
            <li key={mark} className={`grammar-mark grammar-${mark}`}>{label}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
