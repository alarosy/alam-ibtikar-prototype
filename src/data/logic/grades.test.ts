import { describe, expect, it } from 'vitest'
import { gradeLabel, rowTotal, scoreError, sheetSummary, type Bands } from './grades'

const bands: Bands = [
  { label: 'ممتاز', min: 85 },
  { label: 'جيد جداً', min: 75 },
  { label: 'جيد', min: 65 },
  { label: 'مقبول', min: 50 },
]

describe('rowTotal', () => {
  it('adds the three parts', () => {
    expect(rowTotal({ midterm: 25, final: 40, coursework: 18 })).toBe(83)
  })
  it('is empty while any part is missing', () => {
    expect(rowTotal({ midterm: 25, final: null, coursework: 18 })).toBeNull()
  })
})

describe('gradeLabel', () => {
  it.each([
    [100, 'ممتاز', true],
    [85, 'ممتاز', true],
    [84.5, 'جيد جداً', true],
    [65, 'جيد', true],
    [50, 'مقبول', true],
    [49, 'راسب', false],
  ])('%d → %s', (total, label, passed) => {
    expect(gradeLabel(total, bands, 50)).toEqual({ label, passed })
  })
})

describe('scoreError', () => {
  it('accepts empty and values within range', () => {
    expect(scoreError(null, 30)).toBeNull()
    expect(scoreError(0, 30)).toBeNull()
    expect(scoreError(30, 30)).toBeNull()
  })
  it('explains out-of-range values in plain words', () => {
    expect(scoreError(31, 30)).toBe('أكبر درجة هنا 30')
    expect(scoreError(-1, 30)).toBe('الدرجة لا تكون أقل من صفر')
  })
})

describe('sheetSummary', () => {
  it('counts passes and averages complete rows only', () => {
    const s = sheetSummary(
      [
        { midterm: 25, final: 40, coursework: 18 },
        { midterm: 10, final: 20, coursework: 10 },
        { midterm: 20, final: null, coursework: 15 },
      ],
      50,
    )
    expect(s).toEqual({ count: 3, complete: 2, passed: 1, passRate: 50, average: 61.5 })
  })
})
