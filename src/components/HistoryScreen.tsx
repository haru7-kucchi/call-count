import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import { CATEGORIES, type Counts } from '../lib/categories'
import { dailyCsv, downloadCsv, groupByMonth, monthlyCsv, parseDailyCsv } from '../lib/csv'
import { formatDayShort, formatMonthJa, shiftMonth, toMonthKey } from '../lib/date'
import { computeStats, formatRate, sumCounts } from '../lib/stats'

interface Props {
  today: string
  days: Record<string, Counts>
  onBack: () => void
  onImport: (days: Record<string, Counts>) => void
  onDeleteDay: (date: string) => void
  onDeleteAll: () => void
}

type Tab = 'daily' | 'monthly'

function Breakdown({ counts }: { counts: Counts }) {
  const s = computeStats(counts)
  return (
    <div className="breakdown">
      <dl className="bd-stats">
        <div>
          <dt>総架電数</dt>
          <dd>{s.total}</dd>
        </div>
        <div>
          <dt>接続数</dt>
          <dd>{s.connected}</dd>
        </div>
        <div>
          <dt>接続率</dt>
          <dd>{formatRate(s.connectRate)}</dd>
        </div>
        <div>
          <dt>アポ率</dt>
          <dd>{formatRate(s.appointmentRate)}</dd>
        </div>
      </dl>
      <ul className="bd-list">
        {CATEGORIES.map((c) => (
          <li key={c.key}>
            <span>{c.label}</span>
            <span>{counts[c.key]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface RowProps {
  title: string
  counts: Counts
  open: boolean
  onToggle: () => void
  onDelete?: () => void
}

function SummaryRow({ title, counts, open, onToggle, onDelete }: RowProps) {
  const s = computeStats(counts)
  return (
    <li className={`row${open ? ' open' : ''}`}>
      <button type="button" className="row-head" onClick={onToggle} aria-expanded={open}>
        <span className="row-title">{title}</span>
        <span className="row-metrics">
          <span>{s.total}件</span>
          <span>接続 {formatRate(s.connectRate)}</span>
          <span className="row-appo">アポ {s.appointment}</span>
        </span>
      </button>
      {open && (
        <div className="row-body">
          <Breakdown counts={counts} />
          {onDelete && (
            <button type="button" className="danger-btn" onClick={onDelete}>
              この日の記録を削除
            </button>
          )}
        </div>
      )}
    </li>
  )
}

export function HistoryScreen({ today, days, onBack, onImport, onDeleteDay, onDeleteAll }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 同じファイルを再選択できるように
    if (!file) return
    const result = parseDailyCsv(await file.text())
    if (!result.ok) {
      window.alert(`取り込めませんでした\n${result.error}`)
      return
    }
    const dates = Object.keys(result.days).sort()
    const overlap = dates.filter((d) => d in days).length
    const msg =
      `${dates.length}日分（${dates[0]}〜${dates[dates.length - 1]}）を取り込みます。` +
      (overlap > 0 ? `\nこの端末にある同じ日付の記録（${overlap}日分）は上書きされます。` : '')
    if (!window.confirm(msg)) return
    onImport(result.days)
    window.alert(`${dates.length}日分を取り込みました`)
  }

  const deleteDay = (date: string) => {
    const n = computeStats(days[date]).total
    if (!window.confirm(`${formatDayShort(date)}の記録（${n}件）を削除します。\n元に戻せません。よろしいですか？`)) return
    onDeleteDay(date)
    setOpenKey(null)
  }

  const deleteAll = () => {
    const ok = window.confirm(
      'すべての記録を削除します。元に戻せません。\n必要なら先に「日別CSV出力」で保存してください。\n本当に削除しますか？',
    )
    if (!ok) return
    onDeleteAll()
    setOpenKey(null)
  }

  const [tab, setTab] = useState<Tab>('daily')
  const [month, setMonth] = useState(() => toMonthKey(today))
  const [openKey, setOpenKey] = useState<string | null>(null)

  const monthDays = useMemo(
    () =>
      Object.keys(days)
        .filter((d) => toMonthKey(d) === month && computeStats(days[d]).total > 0)
        .sort()
        .reverse(),
    [days, month],
  )
  const monthTotal = useMemo(() => sumCounts(monthDays.map((d) => days[d])), [days, monthDays])
  const months = useMemo(() => groupByMonth(days), [days])
  const monthKeys = useMemo(
    () => Object.keys(months).filter((m) => computeStats(months[m]).total > 0).sort().reverse(),
    [months],
  )

  const toggle = (k: string) => setOpenKey((cur) => (cur === k ? null : k))
  const stamp = today.replaceAll('-', '')

  return (
    <div className="screen history">
      <header className="topbar">
        <button type="button" className="icon-btn" onClick={onBack}>
          ‹ 記録に戻る
        </button>
        <h1 className="brand small">履歴・集計</h1>
      </header>

      <div className="segment" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'daily'} onClick={() => setTab('daily')}>
          日別
        </button>
        <button type="button" role="tab" aria-selected={tab === 'monthly'} onClick={() => setTab('monthly')}>
          月別
        </button>
      </div>

      <div className="history-body">
        {tab === 'daily' ? (
          <>
            <div className="month-nav">
              <button type="button" onClick={() => setMonth((m) => shiftMonth(m, -1))} aria-label="前の月">
                ‹
              </button>
              <span>{formatMonthJa(month)}</span>
              <button
                type="button"
                onClick={() => setMonth((m) => shiftMonth(m, 1))}
                disabled={month >= toMonthKey(today)}
                aria-label="次の月"
              >
                ›
              </button>
            </div>
            <div className="card">
              <h2 className="card-title">{formatMonthJa(month)}の合計</h2>
              <Breakdown counts={monthTotal} />
            </div>
            {monthDays.length === 0 ? (
              <p className="empty">この月の記録はありません</p>
            ) : (
              <ul className="rows">
                {monthDays.map((d) => (
                  <SummaryRow
                    key={d}
                    title={formatDayShort(d) + (d === today ? ' 今日' : '')}
                    counts={days[d]}
                    open={openKey === d}
                    onToggle={() => toggle(d)}
                    onDelete={() => deleteDay(d)}
                  />
                ))}
              </ul>
            )}
          </>
        ) : monthKeys.length === 0 ? (
          <p className="empty">記録はまだありません</p>
        ) : (
          <ul className="rows">
            {monthKeys.map((m) => (
              <SummaryRow key={m} title={formatMonthJa(m)} counts={months[m]} open={openKey === m} onToggle={() => toggle(m)} />
            ))}
          </ul>
        )}
        {Object.keys(days).length > 0 && (
          <button type="button" className="delete-all" onClick={deleteAll}>
            すべての記録を削除
          </button>
        )}
      </div>

      <footer className="bottombar export">
        <button type="button" onClick={() => downloadCsv(`call-count_daily_${stamp}.csv`, dailyCsv(days))}>
          日別CSV出力
        </button>
        <button type="button" onClick={() => downloadCsv(`call-count_monthly_${stamp}.csv`, monthlyCsv(days))}>
          月別CSV出力
        </button>
        <button type="button" className="import-btn" onClick={() => fileRef.current?.click()}>
          CSV取り込み
        </button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={handleFile} />
      </footer>
    </div>
  )
}
