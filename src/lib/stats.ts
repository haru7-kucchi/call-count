import { CATEGORIES, CATEGORY_KEYS, emptyCounts, type Counts } from './categories'

export interface Stats {
  total: number
  connected: number
  connectRate: number
  interested: number
  materials: number
  appointment: number
  appointmentRate: number
}

export function computeStats(c: Counts): Stats {
  const total = CATEGORY_KEYS.reduce((s, k) => s + c[k], 0)
  const connected = CATEGORIES.filter((d) => d.connected).reduce((s, d) => s + c[d.key], 0)
  return {
    total,
    connected,
    connectRate: total > 0 ? connected / total : 0,
    interested: c.interested,
    materials: c.materials,
    appointment: c.appointment,
    appointmentRate: total > 0 ? c.appointment / total : 0,
  }
}

export function sumCounts(list: Iterable<Counts>): Counts {
  const out = emptyCounts()
  for (const c of list) for (const k of CATEGORY_KEYS) out[k] += c[k]
  return out
}

export function formatRate(r: number): string {
  return `${(r * 100).toFixed(1)}%`
}
