import { describe, expect, it } from 'vitest'
import {
  STORAGE_KEY,
  UNDO_LIMIT,
  addRecord,
  canUndo,
  emptyData,
  getDay,
  deleteDay,
  importDays,
  loadData,
  parseData,
  pruneUndo,
  saveData,
  undoLast,
} from './store'

class MemoryStorage implements Storage {
  private m = new Map<string, string>()
  get length() {
    return this.m.size
  }
  clear() {
    this.m.clear()
  }
  getItem(k: string) {
    return this.m.get(k) ?? null
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null
  }
  removeItem(k: string) {
    this.m.delete(k)
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v))
  }
}

const D1 = '2026-12-03'
const D2 = '2026-12-04'

describe('記録とUndo', () => {
  it('ボタン1回で1件加算（連打もすべて加算）', () => {
    let d = emptyData()
    for (let i = 0; i < 5; i++) d = addRecord(d, D1, 'noAnswer')
    d = addRecord(d, D1, 'appointment')
    expect(getDay(d, D1).noAnswer).toBe(5)
    expect(getDay(d, D1).appointment).toBe(1)
  })

  it('最後の操作を順に取り消せる', () => {
    let d = addRecord(addRecord(emptyData(), D1, 'noAnswer'), D1, 'rejected')
    let r = undoLast(d, D1)
    expect(r.undone?.key).toBe('rejected')
    d = r.data
    expect(getDay(d, D1)).toMatchObject({ noAnswer: 1, rejected: 0 })
    r = undoLast(d, D1)
    expect(r.undone?.key).toBe('noAnswer')
    expect(getDay(r.data, D1).noAnswer).toBe(0)
    expect(undoLast(r.data, D1).undone).toBeNull()
  })

  it('前日の操作は当日に取り消せない', () => {
    const d = addRecord(emptyData(), D1, 'noAnswer')
    expect(canUndo(d, D2)).toBe(false)
    expect(undoLast(d, D2).undone).toBeNull()
    const pruned = pruneUndo(d, D2)
    expect(pruned.undo).toHaveLength(0)
    expect(getDay(pruned, D1).noAnswer).toBe(1) // 記録自体は残る
  })

  it('Undo履歴は上限で切り詰める', () => {
    let d = emptyData()
    for (let i = 0; i < UNDO_LIMIT + 10; i++) d = addRecord(d, D1, 'noAnswer')
    expect(d.undo).toHaveLength(UNDO_LIMIT)
    expect(getDay(d, D1).noAnswer).toBe(UNDO_LIMIT + 10)
  })
})

describe('保存と読み込み', () => {
  it('保存したデータを読み戻せる（ブラウザ再起動相当）', () => {
    const s = new MemoryStorage()
    let d = addRecord(emptyData(), D1, 'interested')
    d = addRecord(d, D2, 'materials')
    expect(saveData(d, s)).toBe(true)
    const loaded = loadData(s)
    expect(loaded).toEqual(d)
  })

  it('データ無し・壊れたJSONは空データ', () => {
    const s = new MemoryStorage()
    expect(loadData(s)).toEqual(emptyData())
    s.setItem(STORAGE_KEY, '{broken')
    expect(loadData(s)).toEqual(emptyData())
  })

  it('不正な値は除外・補正する', () => {
    const d = parseData(
      JSON.stringify({
        days: { [D1]: { noAnswer: 3, interested: -2, rejected: 'x' }, bad: { noAnswer: 1 } },
        undo: [{ date: D1, key: 'noAnswer' }, { date: D1, key: 'hack' }],
      }),
    )
    expect(Object.keys(d.days)).toEqual([D1])
    expect(getDay(d, D1)).toMatchObject({ noAnswer: 3, interested: 0, rejected: 0, appointment: 0 })
    expect(d.undo).toEqual([{ date: D1, key: 'noAnswer' }])
  })

  it('保存に失敗しても例外を投げない', () => {
    const s = new MemoryStorage()
    s.setItem = () => {
      throw new Error('QuotaExceeded')
    }
    expect(saveData(emptyData(), s)).toBe(false)
  })
})

describe('取り込み', () => {
  it('該当日だけ上書きし、同じCSVを何度取り込んでも二重にならない', () => {
    let d = addRecord(addRecord(emptyData(), D1, 'noAnswer'), D2, 'rejected')
    const imported = { [D1]: { ...getDay(emptyData(), D1), appointment: 4 } }
    d = importDays(d, imported)
    d = importDays(d, imported)
    expect(getDay(d, D1)).toMatchObject({ noAnswer: 0, appointment: 4 })
    expect(getDay(d, D2).rejected).toBe(1)
    expect(d.undo).toEqual([{ date: D2, key: 'rejected' }])
  })
})

describe('削除', () => {
  it('指定日だけ削除し、その日の取り消し履歴も消える', () => {
    let d = addRecord(addRecord(emptyData(), D1, 'noAnswer'), D2, 'rejected')
    d = deleteDay(d, D1)
    expect(D1 in d.days).toBe(false)
    expect(getDay(d, D2).rejected).toBe(1)
    expect(d.undo).toEqual([{ date: D2, key: 'rejected' }])
    expect(deleteDay(d, '2020-01-01')).toBe(d)
  })
})
