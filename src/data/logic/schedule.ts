/**
 * Weekly schedule (D-001): each group meets 3 times a week on one day pattern,
 * in one of two evening slots.
 *   A = السبت، الاثنين، الأربعاء · B = الأحد، الثلاثاء، الخميس
 *   slot 1 = 4:00–6:00 · slot 2 = 6:00–8:00
 */
export type DayPattern = 'A' | 'B'
export type Slot = 1 | 2

export interface Block {
  groupId: string
  pattern: DayPattern
  slot: Slot
  roomId: string
  teacherId: string
}

export interface Conflict {
  kind: 'room' | 'teacher'
  with: Block
}

export const PATTERNS: DayPattern[] = ['A', 'B']
export const SLOTS: Slot[] = [1, 2]

export const PATTERN_LABELS: Record<DayPattern, string> = {
  A: 'السبت والاثنين والأربعاء',
  B: 'الأحد والثلاثاء والخميس',
}
/** JS weekday numbers (0 = Sunday) for each pattern */
export const PATTERN_DAYS: Record<DayPattern, number[]> = { A: [6, 1, 3], B: [0, 2, 4] }
export const SLOT_TIMES: Record<Slot, { from: string; to: string }> = {
  1: { from: '16:00', to: '18:00' },
  2: { from: '18:00', to: '20:00' },
}

export function patternOfWeekday(day: number): DayPattern | null {
  if (PATTERN_DAYS.A.includes(day)) return 'A'
  if (PATTERN_DAYS.B.includes(day)) return 'B'
  return null
}

/** Strict: a room or a teacher can never hold two groups at the same time. */
export function findConflicts(blocks: Block[], candidate: Block): Conflict[] {
  const sameTime = blocks.filter(
    (b) => b.groupId !== candidate.groupId && b.pattern === candidate.pattern && b.slot === candidate.slot,
  )
  const conflicts: Conflict[] = []
  for (const b of sameTime) if (b.roomId === candidate.roomId) conflicts.push({ kind: 'room', with: b })
  for (const b of sameTime) if (b.teacherId === candidate.teacherId) conflicts.push({ kind: 'teacher', with: b })
  return conflicts
}

/** Every (days, time, room) where both the room and the teacher are free. */
export function freeOptions(
  blocks: Block[],
  who: { groupId: string; teacherId: string },
  roomIds: string[],
): { pattern: DayPattern; slot: Slot; roomId: string }[] {
  const out: { pattern: DayPattern; slot: Slot; roomId: string }[] = []
  for (const pattern of PATTERNS)
    for (const slot of SLOTS)
      for (const roomId of roomIds)
        if (findConflicts(blocks, { ...who, pattern, slot, roomId }).length === 0) out.push({ pattern, slot, roomId })
  return out
}
