import { Button } from '@salad/ui/button'
import { Pill } from '@salad/ui/pill'
import { parseResponse } from 'hono/client'
import { useState, type ReactNode } from 'react'
import { answer, api, partner, saved, useCharges, useEdit, useTargets } from './client'
import { monthly, short, today } from './dates'
import { bunch, label, sentence, sides, sum, usual, within, type Charge, type Joined, type Stream } from './flows'
import { Form, Remove, Stack, Total, Value } from './form'
import { Entry, Group, Mask, Money, Pair, Pending, Section } from './list'
import { useLogo } from './logo'
import { Months, Spent, Visits } from './past'
import { settings } from './settings'
import { useSort } from './sort'
import { Ticks } from './ticks'
import { Top } from './top'

const blank = { category: null, kind: null, counted: null, label: null }

const scope = ({ length }: unknown[]) => (length === 1 ? 'Saved for this charge' : `Saved for ${length} charges`)

type Edit = Partial<Charge['own']>
type Old = Pick<Charge, 'id' | 'amount' | 'own'>[]

const put = (of: string | string[], rule: Edit, alike?: boolean) => parseResponse(api.charges.$put({ json: { of, ...rule, alike } }))

const restore = (rows: Old, alike?: boolean) =>
  Promise.all(bunch(rows, ({ own }) => JSON.stringify(own)).map(({ rows: same }) => put(same.map(({ id }) => id), same[0]!.own, alike)))

export function Rule({
  rows: given,
  visits = given,
  heading,
  whole: all = false,
  back,
  show,
  children,
}: {
  rows: Charge[]
  visits?: Charge[]
  heading: string
  whole?: boolean
  back?: (() => void) | undefined
  show?: (id: string) => void
  children?: ReactNode
}) {
  const [marks, setMarks] = useState<string[]>()
  const marked = visits.filter(({ id }) => marks?.includes(id))
  const rows = marked.length ? marked : given
  const whole = all && !marked.length
  const first = rows[0]!
  const mixed = rows.some(({ group }) => group !== first.group)
  const title = mixed ? `${rows.length} picked` : first.name
  const ids = rows.map(({ id }) => id)
  const named = first.group !== first.merchant
  const vague = first.merchant === first.memo
  const ruled = whole && !named && rows.every(({ own }) => own.category === null && own.counted === null)
  const each = usual(visits, useTargets().data?.since)
  const edit = useEdit()
  const govern = (rule: Edit) => parseResponse(api.merchants.$put({ json: { id: first.merchant, ...rule } }))
  const drawn = rows.find(({ site }) => site)
  const logo = useLogo({
    id: first.group,
    site: drawn?.site,
    image: drawn?.image,
    adopt: !whole && !named && vague && ((label) => put(ids, { label })),
  })

  const save = (rule: Edit) =>
    ruled
      ? edit(() => govern(rule), () => govern(first.rule ?? blank), () => `Saved for every ${first.name} charge`)
      : edit(() => put(whole && named ? first.group : ids, rule), (old) => restore(old), scope)
  const sort = useSort(first, save)
  if (logo.search || sort.search) return logo.search || sort.search

  const rename = (label: string) => {
    if (!label || !whole || named || !vague) return save({ label })
    const rule = ruled && (first.rule ?? blank)
    const run = async () => {
      const old = await put(ids, { ...rule, label }, true)
      if (rule) await govern(blank)
      return old
    }
    const undo = async (old: Old) => {
      await restore(old, true)
      if (rule) await govern(rule)
    }
    return edit(run, undo, scope)
  }

  return (
    <>
      <Top
        key={marked.length}
        title={title}
        rename={{ save: rename, optional: first.label !== null, maxLength: settings.name.long }}
        sub={all || given.length > 1 ? heading : first.memo}
        logo={logo}
        amount={sum(rows)}
        word={
          whole &&
          each &&
          each.amount > 0 && (
            <>
              usually <Money amount={each.amount} /> a month
            </>
          )
        }
        pills={
          <>
            {all && visits.length > 1 ? (
              <Pill title="Pick charges" on={marks !== undefined} pick={() => setMarks(marks ? undefined : [])}>
                {marked.length ? `${marked.length} of ${visits.length} picked` : count(given)}
              </Pill>
            ) : (
              <Pill>{all || given.length > 1 ? count(given) : heading}</Pill>
            )}
            {!all && given.length === 1 && first.pending && <Pending />}
            {sort.pill}
            {first.mask && rows.every(({ card }) => card === first.card) && <Mask bank={first.bank} network={all ? null : first.account} mask={first.mask} />}
          </>
        }
        back={back}
      >
        <Visits rows={visits} on={(day) => rows.some((row) => row.day === day)} />
      </Top>
      {marks ? (
        <Ticks rows={visits} ids={marks} heading="Pick charges to change" set={setMarks} />
      ) : (
        <Months rows={visits} open={first.day}>
          {(row) => <Entry key={row.id} row={row} pick={show && (() => show(row.id))} />}
        </Months>
      )}
      {children}
    </>
  )
}

const count = (rows: Charge[]) => `${rows.length} ${rows[0]!.category === settings.income ? 'deposit' : 'charge'}${rows.length > 1 ? 's' : ''}`

export function Target({ category, goal, close }: { category: string | undefined; goal: number | undefined; close: () => void }) {
  const spent = sides(useCharges().data ?? []).out.filter((row) => !category || row.category === category)
  const each = usual(spent, useTargets().data?.since)
  const [typed, setTyped] = useState<number | null>()
  const title = category ? sentence(category) : 'Target'
  const left = (goal ?? 0) - sum(within(spent, monthly(today())))
  const put = (amount: number) => () => parseResponse(api.targets.$put({ json: { category: category ?? null, amount } }))
  const edit = useEdit()
  const finish = useEdit(close)
  if (goal !== undefined)
    return (
      <>
        <Top
          title={title}
          sub={category ? 'Target' : 'All spending'}
          amount={Math.abs(left)}
          word={left < 0 ? 'over this month' : 'left this month'}
          pills={
            each && (
              <Pill>
                {each.months} month average <Money amount={each.amount} />
              </Pill>
            )
          }
        >
          <Spent rows={spent} goal={goal} months={each?.months ?? 0} />
        </Top>
        <Stack>
          <Value label="A month" amount={goal} save={(amount) => edit(put(amount), put(goal))} />
          <Remove pick={() => finish(put(0), put(goal))} />
        </Stack>
      </>
    )

  const amount = typed === undefined ? (each?.amount ?? null) : typed
  return (
    <Form title={title} save={() => finish(put(amount ?? 0), put(0))}>
      <Value label="A month" amount={amount} change={setTyped} />
      {each && <Total label={`${each.months} month average`} amount={each.amount} />}
      <Button type="submit">Save</Button>
    </Form>
  )
}

export function Linked({ rows, heading, close }: { rows: Joined[]; heading: string; close: () => void }) {
  const [picked, setPicked] = useState<string>()
  const edit = useEdit()
  const [first] = rows
  if (!first) return null
  const shown = rows.filter(({ id }) => !picked || id === picked)
  const alone = shown.length === 1
  const unlink = () => {
    close()
    const { day, id } = shown[0]!.other
    return day ? edit(answer(shown, null), answer(shown, true)) : edit(partner(shown, null), partner(shown, id))
  }

  return (
    <>
      <Top
        title={`${first.came ? 'From' : 'To'} ${first.other.account}`}
        sub="Between your accounts"
        logo={{ picture: first.other.bank && saved(first.other.bank) }}
        amount={sum(shown)}
        pills={<Pill>{alone ? short(shown[0]!.day) : `${shown.length} transfers`}</Pill>}
        back={picked ? () => setPicked(undefined) : undefined}
      />
      <Stack>
        <Section name={heading} amount={sum(shown)}>
          {shown.map((row) => (
            <Group key={row.id}>
              <Pair worded rows={[row]} pick={alone ? undefined : () => setPicked(row.id)} />
            </Group>
          ))}
        </Section>
        {alone && <Remove label="Unlink" pick={unlink} />}
      </Stack>
    </>
  )
}

export function Billing({ stream, close }: { stream: Stream; close: () => void }) {
  const edit = useEdit()
  const finish = useEdit(close)
  const hide = (hidden: boolean) => () => parseResponse(api.streams.$put({ json: { id: stream.id, hidden } }))
  const logo = useLogo({ id: stream.group, site: stream.site, image: stream.image })
  const more = stream.last - stream.average
  const save = (rule: Edit) => edit(() => put(stream.paid.map(({ id }) => id), rule), (old) => restore(old), scope)
  const sort = useSort({ category: stream.category, kind: stream.kind }, save)
  if (logo.search || sort.search) return logo.search || sort.search

  return (
    <>
      <Top
        title={stream.name}
        rename={{ save: (label) => save({ label }), optional: stream.label !== null, maxLength: settings.name.long }}
        sub={label(stream.frequency)}
        logo={logo}
        amount={Math.abs(stream.last)}
        word={stream.next && `next ${short(stream.next)}`}
        pills={
          <>
            {more > 0 && stream.average > 0 && (
              <Pill tone="warm">
                up <Money amount={more} />
              </Pill>
            )}
            {more !== 0 && (
              <Pill>
                usually <Money amount={Math.abs(stream.average)} />
              </Pill>
            )}
            {sort.pill}
            {stream.mask && <Mask bank={stream.bank} network={stream.account} mask={stream.mask} />}
          </>
        }
      >
        <Visits rows={stream.paid} due={stream.next ? { day: stream.next, amount: stream.last } : undefined} />
      </Top>
      <Stack>
        <Section name="Paid" amount={Math.abs(sum(stream.paid))}>
          <Group>
            {stream.paid.map((row) => (
              <Entry key={row.id} row={{ ...stream, ...row, amount: Math.abs(row.amount) }} />
            ))}
          </Group>
        </Section>
        <Remove pick={() => finish(hide(!stream.hidden), hide(stream.hidden))} label={stream.hidden ? 'Recurring' : 'Not recurring'} />
      </Stack>
    </>
  )
}
