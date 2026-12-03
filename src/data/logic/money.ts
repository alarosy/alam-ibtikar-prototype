/**
 * Money is always an integer number of dirhams (1 LYD = 1000 dirhams). Never floats.
 */
export type Dirhams = number

export const DIRHAMS_PER_DINAR = 1000

export function dinars(amount: number): Dirhams {
  return Math.round(amount * DIRHAMS_PER_DINAR)
}

function assertInteger(amount: Dirhams) {
  if (!Number.isInteger(amount)) throw new RangeError(`Money must be integer dirhams, got ${amount}`)
}

/** «1,250 د.ل» · «12.500 د.ل» · «-25 د.ل» */
export function formatMoney(amount: Dirhams, opts: { currency?: boolean } = {}): string {
  assertInteger(amount)
  const sign = amount < 0 ? '-' : ''
  const abs = Math.abs(amount)
  const whole = Math.floor(abs / DIRHAMS_PER_DINAR)
  const frac = abs % DIRHAMS_PER_DINAR
  const wholeText = whole.toLocaleString('en-US')
  const text = frac === 0 ? wholeText : `${wholeText}.${String(frac).padStart(3, '0')}`
  return opts.currency === false ? `${sign}${text}` : `${sign}${text} د.ل`
}

/** A percentage of an amount, rounded to the nearest dirham. */
export function percentOf(amount: Dirhams, percent: number): Dirhams {
  assertInteger(amount)
  return Math.round((amount * percent) / 100)
}

// ── Amount in Arabic words (تفقيط) ──────────────────────────────────────────

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة']
const TENS = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون']
const HUNDREDS = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة']

function below100(n: number): string {
  if (n < 10) return ONES[n] ?? ''
  if (n === 10) return 'عشرة'
  if (n === 11) return 'أحد عشر'
  if (n === 12) return 'اثنا عشر'
  if (n < 20) return `${ONES[n - 10]} عشر`
  const o = n % 10
  const t = TENS[Math.floor(n / 10)] ?? ''
  return o ? `${ONES[o]} و${t}` : t
}

function below1000(n: number): string {
  const parts: string[] = []
  const h = Math.floor(n / 100)
  const r = n % 100
  if (h) parts.push(HUNDREDS[h] ?? '')
  if (r) parts.push(below100(r))
  return parts.join(' و')
}

function numberWords(n: number): string {
  const th = Math.floor(n / 1000)
  const r = n % 1000
  const parts: string[] = []
  if (th) {
    if (th === 1) parts.push('ألف')
    else if (th === 2) parts.push(r ? 'ألفان' : 'ألفا')
    else if (th <= 10) parts.push(`${below1000(th)} آلاف`)
    // «خمسة عشر ألف دينار» but «خمسة عشر ألفاً وخمسمئة دينار»
    else parts.push(`${below1000(th)} ${th % 100 >= 11 && r ? 'ألفاً' : 'ألف'}`)
  }
  if (r) parts.push(below1000(r))
  return parts.join(' و')
}

interface NounForms {
  one: string // دينار واحد
  two: string // ديناران
  plural: string // دنانير (3–10)
  accusative: string // ديناراً (11–99)
  singular: string // دينار (100, 1000 …)
}

const DINAR: NounForms = { one: 'دينار واحد', two: 'ديناران', plural: 'دنانير', accusative: 'ديناراً', singular: 'دينار' }
const DIRHAM: NounForms = { one: 'درهم واحد', two: 'درهمان', plural: 'دراهم', accusative: 'درهماً', singular: 'درهم' }

function counted(n: number, noun: NounForms): string {
  if (n === 1) return noun.one
  if (n === 2) return noun.two
  const r = n % 100
  let words = numberWords(n)
  if (r >= 3 && r <= 10) return `${words} ${noun.plural}`
  if (r >= 11) return `${words} ${noun.accusative}`
  // r is 0, 1 or 2 → singular noun; «مئتان» becomes «مئتا» right before it
  if (words.endsWith('مئتان')) words = `${words.slice(0, -1)}`
  return `${words} ${noun.singular}`
}

/** 162505 → «مئة واثنان وستون ديناراً وخمسمئة وخمسة دراهم» */
export function amountInWords(amount: Dirhams): string {
  assertInteger(amount)
  const abs = Math.abs(amount)
  const d = Math.floor(abs / DIRHAMS_PER_DINAR)
  const m = abs % DIRHAMS_PER_DINAR
  if (d === 0 && m === 0) return 'صفر دينار'
  const parts: string[] = []
  if (d) parts.push(counted(d, DINAR))
  if (m) parts.push(counted(m, DIRHAM))
  return parts.join(' و')
}
