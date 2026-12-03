/** ローカルタイムでの YYYY-MM-DD */
export function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** YYYY-MM-DD / YYYY-MM -> YYYY-MM */
export function toMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7)
}

/** 次のローカル日付の 0:00 までのミリ秒 */
export function msUntilNextDay(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

/** YYYY-MM に月数を加算 */
export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return toDateKey(d).slice(0, 7)
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

export function formatDateJa(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()]
  return `${y}年${m}月${d}日（${wd}）`
}

export function formatDayShort(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()]
  return `${m}/${d}（${wd}）`
}

export function formatMonthJa(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return `${y}年${m}月`
}
