import { describe, expect, it } from 'vitest'
import { findConflicts, freeOptions, type Block } from './schedule'

const blocks: Block[] = [
  { groupId: 'g1', pattern: 'A', slot: 1, roomId: 'r1', teacherId: 't1' },
  { groupId: 'g2', pattern: 'B', slot: 1, roomId: 'r1', teacherId: 't2' },
  { groupId: 'g3', pattern: 'A', slot: 2, roomId: 'r2', teacherId: 't1' },
]

describe('findConflicts', () => {
  it('finds nothing in a free slot', () => {
    expect(findConflicts(blocks, { groupId: 'g9', pattern: 'A', slot: 1, roomId: 'r2', teacherId: 't3' })).toEqual([])
  })

  it('detects a busy room', () => {
    const c = findConflicts(blocks, { groupId: 'g9', pattern: 'A', slot: 1, roomId: 'r1', teacherId: 't3' })
    expect(c).toEqual([{ kind: 'room', with: blocks[0] }])
  })

  it('detects a busy teacher in another room', () => {
    const c = findConflicts(blocks, { groupId: 'g9', pattern: 'A', slot: 2, roomId: 'r3', teacherId: 't1' })
    expect(c).toEqual([{ kind: 'teacher', with: blocks[2] }])
  })

  it('reports both when room and teacher are busy with different groups', () => {
    const c = findConflicts(blocks, { groupId: 'g9', pattern: 'A', slot: 1, roomId: 'r1', teacherId: 't1' })
    expect(c.map((x) => x.kind)).toEqual(['room', 'teacher'])
  })

  it('days A and B never clash', () => {
    expect(findConflicts(blocks, { groupId: 'g9', pattern: 'B', slot: 2, roomId: 'r1', teacherId: 't1' })).toEqual([])
  })

  it('ignores the group’s own current block when moving it', () => {
    expect(findConflicts(blocks, { groupId: 'g1', pattern: 'A', slot: 1, roomId: 'r1', teacherId: 't1' })).toEqual([])
  })
})

describe('freeOptions', () => {
  it('lists every time and room where both room and teacher are free', () => {
    const opts = freeOptions(blocks, { groupId: 'g9', teacherId: 't1' }, ['r1', 'r2'])
    // t1 already teaches at both A times; r1 is taken at B slot 1
    expect(opts).toEqual([
      { pattern: 'B', slot: 1, roomId: 'r2' },
      { pattern: 'B', slot: 2, roomId: 'r1' },
      { pattern: 'B', slot: 2, roomId: 'r2' },
    ])
  })
})
