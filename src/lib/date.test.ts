import { describe, expect, it } from 'vitest'
import { formatDateJa, msUntilNextDay, shiftMonth, toDateKey, toMonthKey } from './date'

describe('日付', () => {
  it('ローカル日付でキーを作る', () => {
    expect(toDateKey(new Date(2026, 11, 3, 23, 59, 59))).toBe('2026-12-03')
    expect(toDateKey(new Date(2026, 11, 4, 0, 0, 0))).toBe('2026-12-04')
    expect(toMonthKey('2026-12-03')).toBe('2026-12')
  })

  it('次の0:00までのミリ秒', () => {
    expect(msUntilNextDay(new Date(2026, 11, 3, 23, 59, 0))).toBe(60_000)
    const now = new Date(2026, 11, 31, 12, 0, 0)
    const next = new Date(now.getTime() + msUntilNextDay(now))
    expect(toDateKey(next)).toBe('2027-01-01')
  })

  it('月送り（年またぎ）', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })

  it('日本語表記', () => {
    expect(formatDateJa('2026-12-03')).toBe('2026年12月3日（木）')
  })
})
