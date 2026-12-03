import { useCallback, useEffect, useRef, useState } from 'react'
import type { CategoryKey, Counts } from '../lib/categories'
import {
  STORAGE_KEY,
  addRecord,
  deleteDay,
  emptyData,
  importDays,
  loadData,
  pruneUndo,
  saveData,
  undoLast,
  type AppData,
  type UndoEntry,
} from '../lib/store'

export function useCallData(today: string) {
  const [data, setData] = useState<AppData>(() => pruneUndo(loadData(), today))
  // 連打時も取りこぼさないよう、最新値は ref で同期的に保持する
  const ref = useRef(data)

  const commit = useCallback((next: AppData) => {
    if (next === ref.current) return
    ref.current = next
    saveData(next)
    setData(next)
  }, [])

  // 日付が変わったら前日の取り消し履歴を破棄
  useEffect(() => {
    commit(pruneUndo(ref.current, today))
  }, [today, commit])

  // 他のタブで更新されたら同期
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return
      const next = pruneUndo(loadData(), today)
      ref.current = next
      setData(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [today])

  const record = useCallback(
    (key: CategoryKey) => commit(addRecord(ref.current, today, key)),
    [today, commit],
  )

  const undo = useCallback((): UndoEntry | null => {
    const { data: next, undone } = undoLast(ref.current, today)
    commit(next)
    return undone
  }, [today, commit])

  const importData = useCallback(
    (days: Record<string, Counts>) => commit(importDays(ref.current, days)),
    [commit],
  )

  const removeDay = useCallback((date: string) => commit(deleteDay(ref.current, date)), [commit])
  const removeAll = useCallback(() => commit(emptyData()), [commit])

  return { data, record, undo, importData, removeDay, removeAll }
}
