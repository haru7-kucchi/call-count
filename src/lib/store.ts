import { CATEGORY_KEYS, emptyCounts, isCategoryKey, type CategoryKey, type Counts } from './categories'

export interface UndoEntry {
  date: string
  key: CategoryKey
}

export interface AppData {
  version: 1
  /** 日付(YYYY-MM-DD) -> 区分ごとの件数 */
  days: Record<string, Counts>
  /** 取り消し用の操作履歴（新しいものが末尾） */
  undo: UndoEntry[]
}

export const STORAGE_KEY = 'call-count:v1'
export const UNDO_LIMIT = 200
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function emptyData(): AppData {
  return { version: 1, days: {}, undo: [] }
}

export function getDay(data: AppData, date: string): Counts {
  return data.days[date] ?? emptyCounts()
}

export function addRecord(data: AppData, date: string, key: CategoryKey): AppData {
  const day = { ...getDay(data, date) }
  day[key] += 1
  const undo = [...data.undo, { date, key }]
  if (undo.length > UNDO_LIMIT) undo.splice(0, undo.length - UNDO_LIMIT)
  return { ...data, days: { ...data.days, [date]: day }, undo }
}

/** 指定日の直近の操作を取り消す。対象がなければ同じオブジェクトを返す */
export function undoLast(data: AppData, date: string): { data: AppData; undone: UndoEntry | null } {
  const last = data.undo[data.undo.length - 1]
  if (!last || last.date !== date) return { data, undone: null }
  const day = { ...getDay(data, date) }
  day[last.key] = Math.max(0, day[last.key] - 1)
  return {
    data: { ...data, days: { ...data.days, [date]: day }, undo: data.undo.slice(0, -1) },
    undone: last,
  }
}

/** 当日以外の操作は取り消し対象から外す（日付が変わったとき用） */
export function pruneUndo(data: AppData, today: string): AppData {
  if (data.undo.every((u) => u.date === today)) return data
  return { ...data, undo: data.undo.filter((u) => u.date === today) }
}

export function canUndo(data: AppData, today: string): boolean {
  const last = data.undo[data.undo.length - 1]
  return !!last && last.date === today
}

/** 取り込んだ日別データで該当日を上書きする（他の日付はそのまま） */
export function importDays(data: AppData, days: Record<string, Counts>): AppData {
  return {
    ...data,
    days: { ...data.days, ...days },
    // 上書きした日の取り消し履歴は整合しなくなるので破棄
    undo: data.undo.filter((u) => !(u.date in days)),
  }
}

/** 指定日の記録を削除（その日の取り消し履歴も破棄） */
export function deleteDay(data: AppData, date: string): AppData {
  if (!(date in data.days)) return data
  const days = { ...data.days }
  delete days[date]
  return { ...data, days, undo: data.undo.filter((u) => u.date !== date) }
}

function toCount(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0
}

/** 保存データを検証して読み込む。壊れている部分は捨てる */
export function parseData(raw: string | null): AppData {
  if (!raw) return emptyData()
  let obj: unknown
  try {
    obj = JSON.parse(raw)
  } catch {
    return emptyData()
  }
  if (!obj || typeof obj !== 'object') return emptyData()
  const src = obj as { days?: unknown; undo?: unknown }
  const data = emptyData()
  if (src.days && typeof src.days === 'object') {
    for (const [date, counts] of Object.entries(src.days as Record<string, unknown>)) {
      if (!DATE_RE.test(date) || !counts || typeof counts !== 'object') continue
      const c = emptyCounts()
      for (const k of CATEGORY_KEYS) c[k] = toCount((counts as Record<string, unknown>)[k])
      data.days[date] = c
    }
  }
  if (Array.isArray(src.undo)) {
    for (const u of src.undo) {
      if (u && typeof u === 'object' && DATE_RE.test(String(u.date)) && isCategoryKey(u.key)) {
        data.undo.push({ date: String(u.date), key: u.key })
      }
    }
    data.undo = data.undo.slice(-UNDO_LIMIT)
  }
  return data
}

export function loadData(storage: Storage | undefined = globalThis.localStorage): AppData {
  try {
    return parseData(storage?.getItem(STORAGE_KEY) ?? null)
  } catch {
    return emptyData()
  }
}

export function saveData(data: AppData, storage: Storage | undefined = globalThis.localStorage): boolean {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
