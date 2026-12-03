import { describe, expect, it } from 'vitest'
import { emptyCounts } from './categories'
import { computeStats, formatRate, sumCounts } from './stats'

describe('computeStats', () => {
  it('0件でもゼロ除算しない', () => {
    const s = computeStats(emptyCounts())
    expect(s).toMatchObject({ total: 0, connected: 0, connectRate: 0, appointmentRate: 0 })
  })

  it('接続数＝話を聞いてくれた＋即断り＋資料送付＋アポ', () => {
    const c = { noAnswer: 10, interested: 3, rejected: 4, unavailable: 2, materials: 2, appointment: 1 }
    const s = computeStats(c)
    expect(s.total).toBe(22)
    expect(s.connected).toBe(10)
    expect(s.connectRate).toBeCloseTo(10 / 22)
    expect(s.appointmentRate).toBeCloseTo(1 / 22)
    expect(s.interested).toBe(3)
    expect(s.materials).toBe(2)
    expect(s.appointment).toBe(1)
    expect(formatRate(s.connectRate)).toBe('45.5%')
  })

  it('sumCounts で合算できる', () => {
    const a = { ...emptyCounts(), noAnswer: 2, appointment: 1 }
    const b = { ...emptyCounts(), noAnswer: 3, rejected: 1 }
    expect(sumCounts([a, b])).toEqual({ ...emptyCounts(), noAnswer: 5, rejected: 1, appointment: 1 })
  })
})
