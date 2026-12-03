import type { ISODate } from './dates'

/** Money-related settings are versioned with the date they take effect. */
export interface Versioned<T> {
  value: T
  effectiveFrom: ISODate
}

export function effectiveValue<T>(versions: Versioned<T>[], on: ISODate): T | undefined {
  let best: Versioned<T> | undefined
  for (const v of versions) if (v.effectiveFrom <= on && (!best || v.effectiveFrom > best.effectiveFrom)) best = v
  return best?.value
}

/**
 * Settings resolve from the most specific level to the least:
 * [group, level, program, institute]. The first one with a value in force wins.
 */
export function resolveSetting<T>(chain: (Versioned<T>[] | undefined)[], on: ISODate): T | undefined {
  for (const versions of chain) {
    if (!versions) continue
    const v = effectiveValue(versions, on)
    if (v !== undefined) return v
  }
  return undefined
}
