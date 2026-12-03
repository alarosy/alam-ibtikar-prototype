export type Bands = { label: string; min: number }[]

export interface Scores {
  midterm: number | null
  final: number | null
  coursework: number | null
}

export function rowTotal(s: Scores): number | null {
  if (s.midterm === null || s.final === null || s.coursework === null) return null
  return s.midterm + s.final + s.coursework
}

export function gradeLabel(total: number, bands: Bands, passMark: number): { label: string; passed: boolean } {
  if (total < passMark) return { label: 'راسب', passed: false }
  const band = [...bands].sort((a, b) => b.min - a.min).find((b) => total >= b.min)
  return { label: band?.label ?? 'مقبول', passed: true }
}

/** Plain-language error for one score box, or null when it is fine. */
export function scoreError(value: number | null, max: number): string | null {
  if (value === null) return null
  if (value < 0) return 'الدرجة لا تكون أقل من صفر'
  if (value > max) return `أكبر درجة هنا ${max}`
  return null
}

export function sheetSummary(rows: Scores[], passMark: number) {
  const totals = rows.map(rowTotal).filter((t): t is number => t !== null)
  const passed = totals.filter((t) => t >= passMark).length
  return {
    count: rows.length,
    complete: totals.length,
    passed,
    passRate: totals.length ? Math.round((passed / totals.length) * 100) : 0,
    average: totals.length ? Math.round((totals.reduce((s, t) => s + t, 0) / totals.length) * 10) / 10 : 0,
  }
}
