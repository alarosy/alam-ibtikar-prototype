import { describe, expect, it } from 'vitest'
import { amountInWords, dinars, formatMoney, percentOf } from './money'

describe('dinars', () => {
  it('converts dinars to integer dirhams', () => {
    expect(dinars(250)).toBe(250_000)
    expect(dinars(12.5)).toBe(12_500)
    expect(dinars(0.001)).toBe(1)
  })
})

describe('formatMoney', () => {
  it('shows whole dinars without decimals', () => {
    expect(formatMoney(1_250_000)).toBe('1,250 د.ل')
  })
  it('shows three decimals when there are dirhams', () => {
    expect(formatMoney(12_500)).toBe('12.500 د.ل')
    expect(formatMoney(162_505)).toBe('162.505 د.ل')
  })
  it('formats zero and negatives', () => {
    expect(formatMoney(0)).toBe('0 د.ل')
    expect(formatMoney(-25_000)).toBe('-25 د.ل')
  })
  it('can omit the currency', () => {
    expect(formatMoney(3_000_000, { currency: false })).toBe('3,000')
  })
  it('rejects non-integer dirhams', () => {
    expect(() => formatMoney(1.5)).toThrow(RangeError)
  })
})

describe('percentOf', () => {
  it('computes an exact percentage in dirhams', () => {
    expect(percentOf(250_000, 10)).toBe(25_000)
    expect(percentOf(350_000, 5)).toBe(17_500)
  })
  it('rounds to the nearest dirham', () => {
    expect(percentOf(333_333, 7)).toBe(23_333)
  })
})

describe('amountInWords', () => {
  it.each([
    [0, 'صفر دينار'],
    [1_000, 'دينار واحد'],
    [2_000, 'ديناران'],
    [3_000, 'ثلاثة دنانير'],
    [10_000, 'عشرة دنانير'],
    [11_000, 'أحد عشر ديناراً'],
    [12_000, 'اثنا عشر ديناراً'],
    [25_000, 'خمسة وعشرون ديناراً'],
    [100_000, 'مئة دينار'],
    [103_000, 'مئة وثلاثة دنانير'],
    [125_000, 'مئة وخمسة وعشرون ديناراً'],
    [200_000, 'مئتا دينار'],
    [250_000, 'مئتان وخمسون ديناراً'],
    [1_000_000, 'ألف دينار'],
    [1_250_000, 'ألف ومئتان وخمسون ديناراً'],
    [2_000_000, 'ألفا دينار'],
    [2_500_000, 'ألفان وخمسمئة دينار'],
    [3_000_000, 'ثلاثة آلاف دينار'],
    [15_000_000, 'خمسة عشر ألف دينار'],
    [500, 'خمسمئة درهم'],
    [12_500, 'اثنا عشر ديناراً وخمسمئة درهم'],
    [162_505, 'مئة واثنان وستون ديناراً وخمسمئة وخمسة دراهم'],
  ])('%i dirhams → %s', (amount, words) => {
    expect(amountInWords(amount)).toBe(words)
  })
})
