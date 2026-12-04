import { useState } from 'react'
import { AlertOctagon, CalendarPlus, CheckCircle2, FlaskConical, X } from 'lucide-react'
import { formatTime } from '../../data/logic/dates'
import { PATTERN_LABELS, SLOT_TIMES, type Conflict, type DayPattern, type Slot } from '../../data/logic/schedule'
import type { BlockInput, ScheduleBlockView, ScheduleView } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState, Notice, PageHeader } from '../../components/ui/Card'
import { Choice, Field } from '../../components/ui/Field'
import { Meter, Tabs } from '../../components/ui/Misc'

export interface SchedulePageProps {
  view: ScheduleView
  canEdit: boolean
  isTeacher: boolean
  onCycleChange: (cycleId: string) => void
  conflictsFor: (input: BlockInput) => Conflict[]
  freeSlotsFor: (input: Pick<BlockInput, 'groupId' | 'teacherId'>, branchId: string) => Omit<BlockInput, 'groupId' | 'teacherId'>[]
  onAdd: (input: BlockInput) => void
}

/** Week order in Libya: Saturday → Thursday. JS weekday numbers with their day pattern. */
const WEEK: { day: number; name: string; pattern: DayPattern }[] = [
  { day: 6, name: 'السبت', pattern: 'A' },
  { day: 0, name: 'الأحد', pattern: 'B' },
  { day: 1, name: 'الاثنين', pattern: 'A' },
  { day: 2, name: 'الثلاثاء', pattern: 'B' },
  { day: 3, name: 'الأربعاء', pattern: 'A' },
  { day: 4, name: 'الخميس', pattern: 'B' },
]
const slotText = (s: Slot) => `${formatTime(SLOT_TIMES[s].from)} – ${formatTime(SLOT_TIMES[s].to)}`

type Tab = 'week' | 'groups'

export function SchedulePage(props: SchedulePageProps) {
  const { view, canEdit, isTeacher, onCycleChange } = props
  const [tab, setTab] = useState<Tab>('week')
  const [branchId, setBranchId] = useState(view.branches[0]?.id ?? '')
  const branchRooms = view.rooms.filter((r) => r.branchId === branchId)
  const [roomId, setRoomId] = useState(branchRooms[0]?.id ?? '')
  const [adding, setAdding] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)

  const roomBlocks = isTeacher ? view.blocks : view.blocks.filter((b) => b.group.roomId === roomId)
  const at = (pattern: DayPattern, slot: Slot) => roomBlocks.filter((b) => b.group.pattern === pattern && b.group.slot === slot)
  const roomName = (id: string | null) => view.rooms.find((r) => r.id === id)?.name ?? ''

  return (
    <div>
      <PageHeader
        eyebrow="الجدول والقاعات"
        title={isTeacher ? 'جدولي' : 'المجموعات والجدول'}
        subtitle={isTeacher ? 'حصصك في الأسبوع. لاقتراح تغيير تواصل مع الاستقبال.' : 'كل مجموعة 3 حصص أسبوعياً، في فترة من فترتين كل مساء. لا يُسمح أبداً بقاعة أو مدرّس في مكانين بالوقت نفسه.'}
        action={canEdit && tab === 'week' && !adding && <Button icon={<CalendarPlus size={20} aria-hidden />} onClick={() => setAdding(true)}>إضافة حصة</Button>}
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <label className="sr-only" htmlFor="cycle">الدورة الزمنية</label>
        <select id="cycle" className="field w-auto" value={view.cycleId} onChange={(e) => onCycleChange(e.target.value)}>
          {view.cycles.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>

      {!isTeacher && (
        <Tabs<Tab> label="عرض" value={tab} onChange={setTab} tabs={[{ value: 'week', label: 'الجدول الأسبوعي حسب القاعة' }, { value: 'groups', label: `المجموعات (${view.groups.length})` }]} />
      )}

      {flash && <div className="mb-4"><Notice tone="success" icon={<CheckCircle2 size={20} aria-hidden />}>{flash}</Notice></div>}

      {adding && canEdit && (
        <AddBlock
          key={view.cycleId}
          {...props}
          defaultBranch={branchId}
          onCancel={() => setAdding(false)}
          onDone={(msg, rid, bid) => {
            setAdding(false)
            setFlash(msg)
            setBranchId(bid)
            setRoomId(rid)
          }}
        />
      )}

      {tab === 'week' && (
        <>
          {!isTeacher && (
            <Card className="mb-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex gap-2" role="group" aria-label="الفرع">
                  {view.branches.map((b) => (
                    <Button
                      key={b.id}
                      size="md"
                      variant={b.id === branchId ? 'primary' : 'secondary'}
                      aria-pressed={b.id === branchId}
                      onClick={() => {
                        setBranchId(b.id)
                        setRoomId(view.rooms.find((r) => r.branchId === b.id)?.id ?? '')
                      }}
                    >
                      {b.name}
                    </Button>
                  ))}
                </div>
                <label htmlFor="room" className="sr-only">القاعة</label>
                <select id="room" className="field w-auto min-w-48" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                  {branchRooms.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.capacity} مقعداً</option>)}
                </select>
              </div>
              <p className="mt-2 text-sm text-ink-700">{view.rooms.find((r) => r.id === roomId)?.equipment}</p>
            </Card>
          )}

          {/* desktop grid */}
          <div className="relative hidden overflow-x-auto rounded-card bg-surface shadow-card md:block">
            <table className="w-full table-fixed text-right">
              <thead>
                <tr className="border-b border-soft text-sm text-ink-700">
                  <th className="w-28 px-3 py-3 font-medium">الفترة</th>
                  {WEEK.map((d) => <th key={d.day} className="px-2 py-3 font-semibold text-ink-900">{d.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {([1, 2] as Slot[]).map((slot) => (
                  <tr key={slot} className="border-b border-soft last:border-0">
                    <th className="px-3 py-3 align-top text-sm font-medium text-ink-700">{slotText(slot)}</th>
                    {WEEK.map((d) => {
                      const items = at(d.pattern, slot)
                      return (
                        <td key={d.day} className="h-28 p-1.5 align-top">
                          {items.length === 0 ? (
                            <div className="grid h-full place-items-center rounded-control border border-dashed border-soft text-sm text-ink-500">فارغة</div>
                          ) : (
                            items.map((b) => <BlockCard key={b.group.id} b={b} showRoom={isTeacher} roomName={roomName(b.group.roomId)} />)
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* phone list */}
          <div className="space-y-3 md:hidden">
            {WEEK.map((d) => (
              <Card key={d.day} pad="small">
                <h2 className="mb-2 font-semibold">{d.name}</h2>
                <ul className="space-y-2">
                  {([1, 2] as Slot[]).map((slot) => {
                    const items = at(d.pattern, slot)
                    return (
                      <li key={slot} className="flex gap-3">
                        <span className="w-24 shrink-0 pt-2 text-sm text-ink-700">{slotText(slot)}</span>
                        <div className="flex-1">
                          {items.length === 0 ? <p className="rounded-control border border-dashed border-soft p-2 text-sm text-ink-500">فارغة</p> : items.map((b) => <BlockCard key={b.group.id} b={b} showRoom={isTeacher} roomName={roomName(b.group.roomId)} />)}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            ))}
          </div>
        </>
      )}

      {tab === 'groups' && (
        <Card pad="none">
          {view.groups.length === 0 ? (
            <div className="p-4"><EmptyState title="لا توجد مجموعات" /></div>
          ) : (
            <ul className="divide-y divide-soft">
              {view.groups.map((g) => {
                const st = g.group.status
                return (
                  <li key={g.group.id} className="grid gap-2 p-4 sm:grid-cols-[1fr_220px] sm:items-center">
                    <div>
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {g.group.code} · {g.programName} — المستوى {g.group.level}
                        {st === 'running' && <Badge tone="success">جارية</Badge>}
                        {st === 'open' && <Badge tone="info">مفتوحة للتسجيل</Badge>}
                        {st === 'postponed' && <Badge tone="warning">مؤجلة: {g.enrolled} من {g.minSize}</Badge>}
                      </p>
                      <p className="text-sm text-ink-700">{g.scheduleText}{g.roomName ? ` · ${g.roomName}` : ''} · المدرّس: {g.teacherName}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Meter value={g.enrolled} max={g.group.capacity} tone={g.enrolled < g.minSize ? 'warning' : 'primary'} label={`${g.enrolled} من ${g.group.capacity}`} />
                      <span className="num shrink-0 text-sm">{g.enrolled} من {g.group.capacity}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      )}
    </div>
  )
}

function BlockCard({ b, showRoom, roomName }: { b: ScheduleBlockView; showRoom: boolean; roomName: string }) {
  return (
    <div className="mb-1 rounded-control border-s-4 border-leaf-700 bg-lime-50 p-2 text-sm">
      <p className="font-bold text-leaf-800">{b.group.code}</p>
      <p className="truncate text-ink-900">{b.programName}</p>
      <p className="truncate text-ink-700">{showRoom ? roomName : b.teacherName}</p>
    </div>
  )
}

function AddBlock({
  view, conflictsFor, freeSlotsFor, onAdd, onCycleChange, defaultBranch, onCancel, onDone,
}: SchedulePageProps & { defaultBranch: string; onCancel: () => void; onDone: (msg: string, roomId: string, branchId: string) => void }) {
  const nextCycle = view.cycles.find((c) => c.id !== view.cycleId && c.id > view.cycleId)?.id
  const candidates = [...view.unscheduled, ...view.blocks]
  const first = view.unscheduled[0] ?? view.blocks[0]
  const [groupId, setGroupId] = useState(first?.group.id ?? '')
  const g = candidates.find((c) => c.group.id === groupId)?.group
  const branchId = g?.branchId ?? defaultBranch
  const rooms = view.rooms.filter((r) => r.branchId === branchId)
  const [pattern, setPattern] = useState<DayPattern>(g?.pattern ?? 'A')
  const [slot, setSlot] = useState<Slot>(g?.slot ?? 1)
  const [roomId, setRoomId] = useState(g?.roomId ?? rooms[0]?.id ?? '')
  const [teacherId, setTeacherId] = useState(g?.teacherId ?? view.teachers[0]?.id ?? '')

  const input: BlockInput = { groupId, pattern, slot, roomId, teacherId }
  const conflicts = groupId && roomId && teacherId ? conflictsFor(input) : []
  const free = groupId && teacherId ? freeSlotsFor({ groupId, teacherId }, branchId).slice(0, 6) : []
  const codeOf = (id: string) => candidates.find((c) => c.group.id === id)?.group.code ?? ''
  const nameOfRoom = (id: string) => view.rooms.find((r) => r.id === id)?.name ?? ''
  const nameOfTeacher = (id: string) => view.teachers.find((t) => t.id === id)?.name ?? ''

  const pickGroup = (id: string) => {
    setGroupId(id)
    const ng = candidates.find((c) => c.group.id === id)?.group
    if (!ng) return
    setTeacherId(ng.teacherId)
    if (ng.roomId) setRoomId(ng.roomId)
    else setRoomId(view.rooms.find((r) => r.branchId === ng.branchId)?.id ?? '')
    if (ng.pattern) setPattern(ng.pattern)
    if (ng.slot) setSlot(ng.slot)
  }

  /** Fills a time where the room and the teacher are both taken, to show the strict block. */
  const tryConflict = () => {
    const busy = view.blocks.find((b) => b.group.id !== groupId && b.group.branchId === branchId)
    if (!busy || !busy.group.pattern || !busy.group.slot || !busy.group.roomId) return
    setPattern(busy.group.pattern)
    setSlot(busy.group.slot)
    setRoomId(busy.group.roomId)
    setTeacherId(busy.group.teacherId)
  }

  return (
    <Card className="mb-5 border-2 border-leaf-700/30">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-xl">إضافة حصة أسبوعية لمجموعة</h2>
        <button type="button" onClick={onCancel} className="grid size-11 place-items-center rounded-control hover:bg-bg" aria-label="إغلاق">
          <X size={22} aria-hidden />
        </button>
      </div>
      {view.unscheduled.length === 0 && nextCycle && (
        <div className="mb-4">
          <Notice tone="info" title="كل مجموعات هذه الدورة لها مواعيد">
            <p>يمكنك هنا نقل مجموعة إلى موعد آخر. المجموعات الجديدة التي تنتظر موعداً في الدورة القادمة.</p>
            <Button size="md" variant="secondary" className="mt-2" onClick={() => onCycleChange(nextCycle)}>انتقل إلى الدورة القادمة</Button>
          </Notice>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <Field label="المجموعة" hint={view.unscheduled.length ? `${view.unscheduled.length} مجموعة بلا موعد بعد` : undefined}>
            {(a) => (
              <select {...a} className="field" value={groupId} onChange={(e) => pickGroup(e.target.value)}>
                {view.unscheduled.length > 0 && (
                  <optgroup label="بلا موعد">
                    {view.unscheduled.map((b) => <option key={b.group.id} value={b.group.id}>{b.group.code} · {b.programName}</option>)}
                  </optgroup>
                )}
                <optgroup label="نقل مجموعة لها موعد">
                  {view.blocks.map((b) => <option key={b.group.id} value={b.group.id}>{b.group.code} · {b.programName}</option>)}
                </optgroup>
              </select>
            )}
          </Field>
          <Choice label="الأيام" value={pattern} onChange={setPattern} options={[{ value: 'A', label: PATTERN_LABELS.A }, { value: 'B', label: PATTERN_LABELS.B }]} />
          <Choice label="الوقت" value={String(slot) as '1' | '2'} onChange={(v) => setSlot(Number(v) as Slot)} options={[{ value: '1', label: slotText(1) }, { value: '2', label: slotText(2) }]} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="القاعة">
              {(a) => (
                <select {...a} className="field" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                  {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              )}
            </Field>
            <Field label="المدرّس">
              {(a) => (
                <select {...a} className="field" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                  {view.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} — {t.specialty}</option>)}
                </select>
              )}
            </Field>
          </div>
          <Button variant="ghost" size="md" icon={<FlaskConical size={18} aria-hidden />} onClick={tryConflict}>جرّب مثالاً على التعارض</Button>
        </div>

        <div className="space-y-3" aria-live="polite">
          {conflicts.length > 0 ? (
            <>
              <Notice tone="danger" icon={<AlertOctagon size={20} aria-hidden />} title="لا يمكن الحفظ: يوجد تعارض">
                <ul className="mt-1 list-disc space-y-1 ps-5">
                  {conflicts.map((c, i) => (
                    <li key={i}>
                      {c.kind === 'room'
                        ? `${nameOfRoom(c.with.roomId)} محجوزة لمجموعة ${codeOf(c.with.groupId)} في هذا الوقت.`
                        : `المدرّس ${nameOfTeacher(c.with.teacherId)} يدرّس مجموعة ${codeOf(c.with.groupId)} في ${nameOfRoom(c.with.roomId)} في هذا الوقت.`}
                    </li>
                  ))}
                </ul>
              </Notice>
              {free.length > 0 && (
                <div>
                  <p className="mb-2 font-semibold">أوقات متاحة للمدرّس نفسه:</p>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {free.map((f, i) => (
                      <li key={i}>
                        <button
                          type="button"
                          className="min-h-12 w-full rounded-control border border-field bg-surface px-3 py-2 text-right text-sm hover:bg-lime-50"
                          onClick={() => {
                            setPattern(f.pattern)
                            setSlot(f.slot)
                            setRoomId(f.roomId)
                          }}
                        >
                          <span className="block font-semibold">{nameOfRoom(f.roomId)}</span>
                          {PATTERN_LABELS[f.pattern]} · {slotText(f.slot)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <Notice tone="success" icon={<CheckCircle2 size={20} aria-hidden />} title="لا يوجد تعارض">
              القاعة والمدرّس متاحان {PATTERN_LABELS[pattern]}، {slotText(slot)}.
            </Notice>
          )}
          <div className="flex gap-2 pt-2">
            <Button
              disabled={conflicts.length > 0 || !groupId}
              onClick={() => {
                onAdd(input)
                onDone(`حُدّد موعد مجموعة ${codeOf(groupId)}: ${PATTERN_LABELS[pattern]}، ${slotText(slot)}، ${nameOfRoom(roomId)}.`, roomId, branchId)
              }}
            >
              حفظ الموعد
            </Button>
            <Button variant="secondary" onClick={onCancel}>إلغاء</Button>
          </div>
        </div>
      </div>
    </Card>
  )
}
