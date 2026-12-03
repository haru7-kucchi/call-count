import { describe, expect, it } from 'vitest'
import { emptyCounts } from './categories'
import { dailyCsv, monthlyCsv, parseDailyCsv } from './csv'

const days = {
  '2026-12-02': { ...emptyCounts(), noAnswer: 3, appointment: 1 },
  '2026-11-30': { ...emptyCounts(), rejected: 2, interested: 2 },
  '2026-12-01': { ...emptyCounts(), materials: 1, unavailable: 1 },
}

describe('CSV', () => {
  it('日別CSVは日付昇順', () => {
    const lines = dailyCsv(days).trim().split('\r\n')
    expect(lines[0]).toBe(
      '日付,不在,話を聞いてくれた,即断り,担当者不在,資料送付,アポイント獲得,総架電数,接続数,接続率(%),アポイント率(%)',
    )
    expect(lines.slice(1).map((l) => l.split(',')[0])).toEqual(['2026-11-30', '2026-12-01', '2026-12-02'])
    expect(lines[3]).toBe('2026-12-02,3,0,0,0,0,1,4,1,25.0,25.0')
  })

  it('月別CSVは月ごとに合算', () => {
    const lines = monthlyCsv(days).trim().split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toBe('2026-11,0,2,2,0,0,0,4,4,100.0,0.0')
    expect(lines[2]).toBe('2026-12,3,0,0,1,1,1,6,2,33.3,16.7')
  })
})

describe('CSV取り込み', () => {
  it('出力した日別CSV（BOM付き）をそのまま読み戻せる', () => {
    const r = parseDailyCsv('﻿' + dailyCsv(days))
    expect(r).toEqual({ ok: true, days })
  })

  it('月別CSVや不正な値は拒否する', () => {
    expect(parseDailyCsv(monthlyCsv(days)).ok).toBe(false)
    expect(parseDailyCsv('').ok).toBe(false)
    const bad = dailyCsv(days).replace('2026-12-02,3', '2026-12-02,-1')
    expect(parseDailyCsv(bad)).toMatchObject({ ok: false })
    expect(parseDailyCsv(dailyCsv(days).replace('2026-12-01', '12/1')).ok).toBe(false)
  })

  it('列の順番が違っても見出しで判定する', () => {
    const csv = '日付,アポイント獲得,不在,話を聞いてくれた,即断り,担当者不在,資料送付\n2026-12-05,2,7,1,0,0,0\n'
    const r = parseDailyCsv(csv)
    expect(r.ok && r.days['2026-12-05']).toMatchObject({ appointment: 2, noAnswer: 7, interested: 1 })
  })
})
