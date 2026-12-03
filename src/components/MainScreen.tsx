import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, type CategoryKey, type Counts } from '../lib/categories'
import { formatDateJa } from '../lib/date'
import { computeStats, formatRate } from '../lib/stats'
import { RecordButton } from './RecordButton'

interface Props {
  today: string
  counts: Counts
  canUndo: boolean
  lastKey: CategoryKey | null
  onRecord: (key: CategoryKey) => void
  onUndo: () => CategoryKey | null
  onOpenHistory: () => void
}

const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.label])) as Record<CategoryKey, string>

export function MainScreen({ today, counts, canUndo, lastKey, onRecord, onUndo, onOpenHistory }: Props) {
  const s = computeStats(counts)
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const handleUndo = () => {
    const undone = onUndo()
    if (!undone) return
    setToast(`「${LABEL[undone]}」を取り消しました`)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 1800)
  }

  return (
    <div className="screen main">
      <header className="topbar">
        <div>
          <h1 className="brand">Call-Count</h1>
          <p className="date">{formatDateJa(today)}</p>
        </div>
        <button type="button" className="icon-btn" onClick={onOpenHistory}>
          履歴・集計
        </button>
      </header>

      <section className="kpis" aria-label="本日の集計">
        <div className="kpi">
          <span className="kpi-label">架電数</span>
          <span key={s.total} className="kpi-value pop">
            {s.total}
          </span>
        </div>
        <div className="kpi">
          <span className="kpi-label">接続率</span>
          <span className="kpi-value">{formatRate(s.connectRate)}</span>
        </div>
        <div className="kpi kpi-accent">
          <span className="kpi-label">アポ</span>
          <span key={s.appointment} className="kpi-value pop">
            {s.appointment}
          </span>
        </div>
      </section>
      <p className="subline">
        接続 {s.connected}件 ・ アポ率 {formatRate(s.appointmentRate)}
      </p>

      <section className="rec-grid" aria-label="結果を記録">
        {CATEGORIES.map((def) => (
          <RecordButton key={def.key} def={def} count={counts[def.key]} onPress={() => onRecord(def.key)} />
        ))}
      </section>

      <footer className="bottombar">
        <button type="button" className="undo-btn" onClick={handleUndo} disabled={!canUndo}>
          ↶ 取り消す{canUndo && lastKey ? `（${LABEL[lastKey]}）` : ''}
        </button>
      </footer>

      <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  )
}
