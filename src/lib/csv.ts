import { CATEGORIES, emptyCounts, type Counts } from './categories'
import { toMonthKey } from './date'
import { computeStats, sumCounts } from './stats'

const HEADER_COUNTS = CATEGORIES.map((c) => c.label)
const HEADER_STATS = ['総架電数', '接続数', '接続率(%)', 'アポイント率(%)']

function row(first: string, c: Counts): string {
  const s = computeStats(c)
  return [
    first,
    ...CATEGORIES.map((d) => c[d.key]),
    s.total,
    s.connected,
    (s.connectRate * 100).toFixed(1),
    (s.appointmentRate * 100).toFixed(1),
  ].join(',')
}

/** 日別CSV（日付昇順） */
export function dailyCsv(days: Record<string, Counts>): string {
  const lines = [['日付', ...HEADER_COUNTS, ...HEADER_STATS].join(',')]
  for (const date of Object.keys(days).sort()) lines.push(row(date, days[date]))
  return lines.join('\r\n') + '\r\n'
}

export function groupByMonth(days: Record<string, Counts>): Record<string, Counts> {
  const groups: Record<string, Counts[]> = {}
  for (const [date, c] of Object.entries(days)) (groups[toMonthKey(date)] ??= []).push(c)
  return Object.fromEntries(Object.entries(groups).map(([m, list]) => [m, sumCounts(list)]))
}

/** 月別CSV（月昇順） */
export function monthlyCsv(days: Record<string, Counts>): string {
  const months = groupByMonth(days)
  const lines = [['月', ...HEADER_COUNTS, ...HEADER_STATS].join(',')]
  for (const m of Object.keys(months).sort()) lines.push(row(m, months[m]))
  return lines.join('\r\n') + '\r\n'
}

/** CSVを保存（iPhoneでは共有シート、それ以外はダウンロード） */
export async function downloadCsv(filename: string, csv: string): Promise<void> {
  // Excelで文字化けしないようBOMを付与
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' })
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (isIOS && typeof navigator.canShare === 'function') {
    const file = new File([blob], filename, { type: 'text/csv' })
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        return
      } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return
      }
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export type ParseResult = { ok: true; days: Record<string, Counts> } | { ok: false; error: string }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** 日別CSV（このアプリで出力した形式）を読み込む。列は見出し名で判定する */
export function parseDailyCsv(text: string): ParseResult {
  const lines = text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '')
  if (lines.length === 0) return { ok: false, error: 'ファイルが空です' }
  const header = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
  if (header[0] !== '日付') {
    return { ok: false, error: '日別CSVではありません（月別CSVは取り込めません）' }
  }
  const cols = CATEGORIES.map((c) => ({ key: c.key, idx: header.indexOf(c.label) }))
  const missing = CATEGORIES.filter((_, i) => cols[i].idx < 0).map((c) => c.label)
  if (missing.length > 0) return { ok: false, error: `列が見つかりません：${missing.join('、')}` }

  const days: Record<string, Counts> = {}
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''))
    const date = cells[0]
    if (!DATE_RE.test(date) || Number.isNaN(new Date(date).getTime())) {
      return { ok: false, error: `${i + 1}行目の日付が不正です：${date}` }
    }
    const c = emptyCounts()
    for (const { key, idx } of cols) {
      const raw = cells[idx] ?? ''
      const n = raw === '' ? 0 : Number(raw)
      if (!Number.isInteger(n) || n < 0) {
        return { ok: false, error: `${i + 1}行目の件数が不正です：${raw}` }
      }
      c[key] = n
    }
    days[date] = c
  }
  if (Object.keys(days).length === 0) return { ok: false, error: '取り込むデータがありません' }
  return { ok: true, days }
}
