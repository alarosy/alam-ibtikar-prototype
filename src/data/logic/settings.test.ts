import { describe, expect, it } from 'vitest'
import { effectiveValue, resolveSetting } from './settings'

const fee = [
  { value: 320_000, effectiveFrom: '2026-01-01' },
  { value: 350_000, effectiveFrom: '2026-09-01' },
  { value: 380_000, effectiveFrom: '2027-01-16' },
]

describe('effectiveValue', () => {
  it('returns the value in force on the date', () => {
    expect(effectiveValue(fee, '2026-08-31')).toBe(320_000)
    expect(effectiveValue(fee, '2026-09-01')).toBe(350_000)
    expect(effectiveValue(fee, '2026-12-06')).toBe(350_000)
    expect(effectiveValue(fee, '2027-02-01')).toBe(380_000)
  })
  it('does not depend on the order versions were saved in', () => {
    expect(effectiveValue([...fee].reverse(), '2026-12-06')).toBe(350_000)
  })
  it('returns undefined before the first version', () => {
    expect(effectiveValue(fee, '2025-12-31')).toBeUndefined()
  })
})

describe('resolveSetting', () => {
  const institute = [{ value: 30_000, effectiveFrom: '2026-01-01' }]
  const program = [{ value: 35_000, effectiveFrom: '2026-10-01' }]

  it('takes the most specific level that has a value on that date', () => {
    expect(resolveSetting([undefined, undefined, program, institute], '2026-12-06')).toBe(35_000)
  })
  it('falls back to the institute when the specific value is not yet in force', () => {
    expect(resolveSetting([undefined, undefined, program, institute], '2026-09-15')).toBe(30_000)
  })
})
