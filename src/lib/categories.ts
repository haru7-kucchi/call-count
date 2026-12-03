export const CATEGORY_KEYS = [
  'noAnswer',
  'interested',
  'rejected',
  'unavailable',
  'materials',
  'appointment',
] as const

export type CategoryKey = (typeof CATEGORY_KEYS)[number]

export type Counts = Record<CategoryKey, number>

export interface CategoryDef {
  key: CategoryKey
  label: string
  en: string
  /** 担当者と話せた（接続）とみなすか */
  connected: boolean
}

export const CATEGORIES: readonly CategoryDef[] = [
  { key: 'noAnswer', label: '不在', en: 'No Answer', connected: false },
  { key: 'interested', label: '話を聞いてくれた', en: 'Interested', connected: true },
  { key: 'rejected', label: '即断り', en: 'Rejected', connected: true },
  { key: 'unavailable', label: '担当者不在', en: 'Person Unavailable', connected: false },
  { key: 'materials', label: '資料送付', en: 'Materials Sent', connected: true },
  { key: 'appointment', label: 'アポイント獲得', en: 'Appointment', connected: true },
]

export function emptyCounts(): Counts {
  return { noAnswer: 0, interested: 0, rejected: 0, unavailable: 0, materials: 0, appointment: 0 }
}

export function isCategoryKey(v: unknown): v is CategoryKey {
  return typeof v === 'string' && (CATEGORY_KEYS as readonly string[]).includes(v)
}
