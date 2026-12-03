/** Dates are plain ISO strings 'YYYY-MM-DD', computed in UTC so the browser's timezone never shifts a day. */
export type ISODate = string

const toDate = (iso: ISODate) => new Date(`${iso}T00:00:00Z`)
const toIso = (d: Date) => d.toISOString().slice(0, 10)

export function addDays(iso: ISODate, days: number): ISODate {
  const d = toDate(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return toIso(d)
}

export const maxDate = (a: ISODate, b: ISODate): ISODate => (a > b ? a : b)

export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)
}

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
/** Index = JS getUTCDay(): 0 Sunday … 6 Saturday. */
export const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const

export const weekday = (iso: ISODate) => toDate(iso).getUTCDay()
export const dayName = (iso: ISODate) => DAY_NAMES[weekday(iso)] ?? ''

/** «6 ديسمبر 2026» */
export function formatDateLong(iso: ISODate): string {
  const d = toDate(iso)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** «06/12/2026» */
export function formatDateShort(iso: ISODate): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

/** «الأحد 6 ديسمبر» */
export const formatDayMonth = (iso: ISODate) => {
  const d = toDate(iso)
  return `${dayName(iso)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/** '17:10' → «5:10 م» */
export function formatTime(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'م' : 'ص'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}

export function ageOn(birthDate: ISODate, on: ISODate): number {
  const b = toDate(birthDate)
  const o = toDate(on)
  let age = o.getUTCFullYear() - b.getUTCFullYear()
  if (o.getUTCMonth() < b.getUTCMonth() || (o.getUTCMonth() === b.getUTCMonth() && o.getUTCDate() < b.getUTCDate())) age--
  return age
}
