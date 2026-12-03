import { useEffect, useState } from 'react'
import { msUntilNextDay, toDateKey } from '../lib/date'

/**
 * 現在の日付キー(YYYY-MM-DD)を返す。
 * 0:00 のタイマーに加え、iPhoneでアプリがバックグラウンドから戻った時にも再判定する
 * （iOSはバックグラウンド中にタイマーを止めるため）。
 */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()))

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const check = () => setToday(toDateKey(new Date()))
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        check()
        schedule()
      }, msUntilNextDay(new Date()) + 500)
    }
    const onWake = () => {
      check()
      schedule()
    }
    schedule()
    // 念のため定期チェック（スリープ復帰でタイマーがずれた場合の保険）
    const interval = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', onWake)
    window.addEventListener('focus', onWake)
    window.addEventListener('pageshow', onWake)
    return () => {
      clearTimeout(timer)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onWake)
      window.removeEventListener('focus', onWake)
      window.removeEventListener('pageshow', onWake)
    }
  }, [])

  return today
}
