import { useEffect, useRef, useState } from 'react'
import type { HistoryEntry } from '../lib/reducer'
import type { Lang } from '../lib/types'

const TYPE_INTERVAL_MS = 18

/** Newest entry types itself out; older entries render as plain text. */
export function HistoryFeed({ entries, lang, title }: { entries: HistoryEntry[]; lang: Lang; title: string }) {
  const newest = entries[0]
  const newestId = newest?.id
  const fullText = newest ? `${newest.de} — ${newest[lang]}` : ''
  const [typed, setTyped] = useState(fullText.length)
  const prevIdRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    const isNewEntry = prevIdRef.current !== newestId
    prevIdRef.current = newestId
    if (!isNewEntry) {
      // Language switched without a new sentence: show the new translation immediately.
      setTyped(fullText.length)
      return
    }
    setTyped(0)
    const interval = setInterval(() => {
      setTyped((count) => {
        if (count >= fullText.length) {
          clearInterval(interval)
          return count
        }
        return count + 1
      })
    }, TYPE_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [newestId, fullText])

  return (
    <div className="history">
      <div className="history-rule">{title}</div>
      <ul>
        {entries.map((entry, i) => (
          <li key={entry.id} className={i === 0 ? 'history-newest' : ''}>
            {i === 0 ? fullText.slice(0, typed) : `${entry.de} — ${entry[lang]}`}
          </li>
        ))}
      </ul>
    </div>
  )
}
