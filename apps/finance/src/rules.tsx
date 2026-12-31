import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Heading } from '@salad/ui/drawer'
import { Field, Fields, Select, TextEdit } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { parseResponse } from 'hono/client'
import { useState, type ReactNode } from 'react'
import { answer, api, partner, saved, useCategories, useCharges, useEdit, useTargets } from './client'
import { monthly, short, today } from './dates'
import { bunch, code, label, moved, sentence, sides, sum, usual, within, type Charge, type Joined, type Sort, type Stream } from './flows'
import { Boxes, Form, Picked, Remove, Result, Search, Stack, Total, Value } from './form'
import { Entry, Group, Mask, Money, Pair, Pending, Section } from './list'
import { useLogo } from './logo'
import { Months, Spent, Visits } from './past'
import { settings } from './settings'
import { Top } from './top'

const Name = ({ value, hint, save }: { value: string | null; hint: string; save: (label: string) => void }) => (
  <Field label="Name">
    <TextEdit optional value={value ?? ''} placeholder={hint} maxLength={settings.name.long} save={save} />
  </Field>
)

const blank = { category: null, kind: null, counted: null, label: null }

const scope = ({ length }: unknown[]) => (length === 1 ? 'Saved for this charge' : `Saved for ${length} charges`)

type Edit = Partial<Charge['own']>
type Old = Pick<Charge, 'id' | 'amount' | 'own'>[]

const put = (of: string | string[], rule: Edit, alike?: boolean) => parseResponse(api.charges.$put({ json: { of, ...rule, alike } }))

const restore = (rows: Old, alike?: boolean) =>
  Promise.all(bunch(rows, ({ own }) => JSON.stringify(own)).map(({ rows: same }) => put(same.map(({ id }) => id), same[0]!.own, alike)))

function useSort({ category, kind }: Sort, save: (rule: Edit) => void) {
  const [picking, setPicking] = useState(false)
  const known = useCategories().data ?? []
  return {
    search: picking && (
      <Kinds
        category={category}
        now={kind}
        kinds={[...new Set(known.filter((row) => row.category === category).map(({ kind }) => kind))].toSorted()}
        back={() => setPicking(false)}
        pick={(kind) => {
          setPicking(false)
          save({ category, kind })
        }}
      />
    ),
    fields: (
      <Boxes words={[sentence(category), sentence(kind)]}>
        <Field label="Category">
          <Select value={category} onChange={({ target: { value } }) => save({ category: value, kind: null, counted: !moved(value) })}>
            {[...new Set([category, ...known.map(({ category }) => category)])].map((name) => (
              <option key={name} value={name}>
                {sentence(name)}
              </option>
            ))}
          </Select>
        </Field>
        <Picked label="Kind" name={sentence(kind)} open={() => setPicking(true)} />
      </Boxes>
    ),
  }
}

export function Rule({
  rows,
  visits = [],
  heading,
  title,
  whole = false,
  back,
  show,
  children,
}: {
  rows: Charge[]
  visits?: Charge[]
  heading: string
  title?: string
  whole?: boolean
  back?: (() => void) | undefined
  show?: (id: string) => void
  children?: ReactNode
}) {
  const first = rows[0]!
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
    name: first.name,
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

  const name = (label: string) => {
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
      {title ? (
        <Heading title={title} back={back} />
      ) : (
        <Top
          title={first.name}
          sub={whole ? heading : first.memo}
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
              <Pill>{whole ? count(rows) : heading}</Pill>
              {!whole && first.pending && <Pending />}
              {first.mask && rows.every(({ card }) => card === first.card) && <Mask bank={first.bank} network={whole ? null : first.account} mask={first.mask} />}
            </>
          }
          back={back}
        >
          <Visits rows={visits} on={(day) => rows.some((row) => row.day === day)} />
        </Top>
      )}
      <Stack>
        <Name value={first.label} hint={(first.label && first.memo) || first.name} save={name} />
        {title && logo.field}
        {sort.fields}
        <Fields label="Counts as">
          <Choice
            label="Counts as"
            options={[
              { key: 'true', label: first.category === settings.income ? 'Income' : 'Spending' },
              { key: 'false', label: 'Not counted' },
            ]}
            value={String(first.counted)}
            change={(key) => save({ counted: key === 'true' })}
          />
        </Fields>
        {title ? (
          <Section name={heading} amount={sum(rows)}>
            <Group>
              {rows.map((row) => (
                <Entry key={row.id} row={row} />
              ))}
            </Group>
          </Section>
        ) : (
          <Months rows={visits} open={first.day}>
            {(row) => <Entry key={row.id} row={row} pick={show && (() => show(row.id))} />}
          </Months>
        )}
      </Stack>
      {children}
    </>
  )
}

const count = (rows: Charge[]) => `${rows.length} ${rows[0]!.category === settings.income ? 'deposit' : 'charge'}${rows.length > 1 ? 's' : ''}`

const Kinds = ({ category, kinds, now, back, pick }: Pick<Sort, 'category'> & { now: string; kinds: string[]; back: () => void; pick: (kind: string) => void }) => (
  <Search
    title="Kind"
    scope={category}
    hint="Find or type a kind"
    find={async (typed) => {
      const near = kinds.filter((kind) => kind.includes(code(typed)))
      return near.includes(code(typed)) ? near : [...near, typed]
    }}
    back={back}
    empty={[now, ...kinds.filter((kind) => kind !== now)].map((kind) => (
      <Result key={kind} on={kind === now} name={sentence(kind)} pick={() => pick(kind)} />
    ))}
  >
    {(kind) => <Result key={kind} name={sentence(kind)} label={kinds.includes(kind) ? '' : 'New'} pick={() => pick(kind)} />}
  </Search>
)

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
        </Stack>
        <Remove pick={() => finish(put(0), put(goal))} />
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
      </Stack>
      {alone && <Remove label="Unlink" pick={unlink} />}
    </>
  )
}

export function Billing({ stream, close }: { stream: Stream; close: () => void }) {
  const edit = useEdit()
  const finish = useEdit(close)
  const hide = (hidden: boolean) => () => parseResponse(api.streams.$put({ json: { id: stream.id, hidden } }))
  const logo = useLogo({ id: stream.group, name: stream.name, site: stream.site, image: stream.image })
  const more = stream.last - stream.average
  const save = (rule: Edit) => edit(() => put(stream.paid.map(({ id }) => id), rule), (old) => restore(old), scope)
  const sort = useSort(stream, save)
  if (logo.search || sort.search) return logo.search || sort.search

  return (
    <>
      <Top
        title={stream.name}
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
            {stream.mask && <Mask bank={stream.bank} network={stream.account} mask={stream.mask} />}
          </>
        }
      >
        <Visits rows={stream.paid} due={stream.next ? { day: stream.next, amount: stream.last } : undefined} />
      </Top>
      <Stack>
        <Name value={stream.label} hint={(stream.label && stream.paid[0]?.memo) || stream.name} save={(label) => save({ label })} />
        {sort.fields}
        <Section name="Paid" amount={Math.abs(sum(stream.paid))}>
          <Group>
            {stream.paid.map((row) => (
              <Entry key={row.id} row={{ ...stream, ...row, amount: Math.abs(row.amount) }} />
            ))}
          </Group>
        </Section>
      </Stack>
      <Remove pick={() => finish(hide(!stream.hidden), hide(stream.hidden))} label={stream.hidden ? 'Recurring' : 'Not recurring'} />
    </>
  )
}
