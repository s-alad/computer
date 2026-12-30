import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Heading } from '@salad/ui/drawer'
import { Fact } from '@salad/ui/fact'
import { Field, Fields, Select, TextEdit } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { parseResponse } from 'hono/client'
import { useState, type ReactNode } from 'react'
import { answer, api, partner, useCategories, useCharges, useEdit, useTargets } from './client'
import { monthly, move, short, today } from './dates'
import { bunch, code, label, moved, sentence, sides, sum, type Charge, type Joined, type Sort, type Stream } from './flows'
import { Form, Picked, Remove, Result, Search, Stack, Total, Value } from './form'
import { Entry, Group, Mask, Money, Pair, Section } from './list'
import { useLogo } from './logo'
import { settings } from './settings'

const Name = ({ value, hint, save }: { value: string | null; hint: string; save: (label: string) => void }) => (
  <Field label="Name">
    <TextEdit optional value={value ?? ''} placeholder={hint} maxLength={settings.name.long} save={save} />
  </Field>
)

const blank = { category: null, kind: null, counted: null }

const scope = (count: number) => (count === 1 ? 'Saved for this charge' : `Saved for ${count} charges`)

type Edit = { category?: string | null; kind?: string | null; counted?: boolean | null; label?: string }

const put = (of: string | string[], rule: Edit, alike?: boolean) => parseResponse(api.charges.$put({ json: { of, ...rule, alike } }))

const restore = <Row extends { id: string; amount: number }>(rows: Row[], old: (row: Row) => Edit) =>
  Promise.all(bunch(rows, (row) => JSON.stringify(old(row))).map(({ rows: same }) => put(same.map(({ id }) => id), old(same[0]!))))

function useSort({ category, kind }: Sort, save: (rule: Edit) => void) {
  const [picking, setPicking] = useState(false)
  const known = useCategories().data ?? []
  return {
    search: picking && (
      <Kinds
        category={category}
        kinds={[...new Set(known.filter((row) => row.category === category).map(({ kind }) => kind))].toSorted()}
        back={() => setPicking(false)}
        pick={(kind) => {
          setPicking(false)
          save({ category, kind })
        }}
      />
    ),
    fields: (
      <>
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
      </>
    ),
  }
}

export function Rule({
  rows,
  heading,
  title,
  back,
  show,
  children,
}: {
  rows: Charge[]
  heading: string
  title?: string
  back?: (() => void) | undefined
  show?: (id: string) => void
  children?: ReactNode
}) {
  const first = rows[0]!
  const ids = rows.map(({ id }) => id)
  const whole = show !== undefined
  const named = first.group !== first.merchant
  const vague = first.merchant === first.memo
  const ruled = whole && !named && rows.every(({ own }) => own.category === null && own.counted === null)
  const edit = useEdit('charges')
  const govern = (rule: Edit) => parseResponse(api.merchants.$put({ json: { id: first.merchant, ...rule } }))
  const drawn = rows.find(({ site }) => site)
  const logo = useLogo({
    id: first.group,
    name: first.name,
    site: drawn?.site,
    image: drawn?.image,
    list: 'charges',
    adopt: !whole && !named && vague && ((label) => put(ids, { label })),
  })

  const save = (rule: Edit, old = ({ own, rule }: Charge): Edit => (ruled && rule) || own) => {
    const changed = { ids }
    if (ruled) return edit(() => govern(rule), () => govern(old(first)), () => `Saved for every ${first.name} charge`)
    if (whole && named) {
      const run = async () => {
        changed.ids = await put(first.group, rule)
      }
      return edit(run, () => put(changed.ids, old(first)), () => scope(changed.ids.length))
    }
    return edit(() => put(ids, rule), () => restore(rows, old), () => scope(ids.length))
  }
  const sort = useSort(first, save)
  if (logo.search || sort.search) return logo.search || sort.search

  const name = (label: string) => {
    if (!label || !whole || named || !vague) return save({ label }, ({ label }) => ({ label: label ?? '' }))
    const rule = ruled && first.rule
    const changed = { ids }
    const run = async () => {
      changed.ids = await put(ids, { label, ...rule }, true)
      if (rule) await govern(blank)
    }
    const undo = async () => {
      await put(changed.ids, { label: '', ...(rule && blank) }, true)
      if (rule) await govern(rule)
    }
    return edit(run, undo, () => scope(changed.ids.length))
  }

  return (
    <>
      <Heading title={title ?? first.name} back={back} />
      <Stack>
        <Name value={first.label} hint={(first.label && first.memo) || first.name} save={name} />
        {logo.field}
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
        <Section name={heading} amount={sum(rows)}>
          <Group>
            {rows.map((row) => (
              <Entry key={row.id} row={row} card={!whole && !title} pick={show && (() => show(row.id))} />
            ))}
          </Group>
        </Section>
      </Stack>
      {children}
    </>
  )
}

const Kinds = ({ category, kinds, back, pick }: Pick<Sort, 'category'> & { kinds: string[]; back: () => void; pick: (kind: string) => void }) => (
  <Search
    title="Kind"
    scope={category}
    hint="Find or type a kind"
    find={async (typed) => {
      const near = kinds.filter((kind) => kind.includes(code(typed)))
      return near.includes(code(typed)) ? near : [...near, typed]
    }}
    back={back}
    empty={kinds.map((kind) => (
      <Result key={kind} name={sentence(kind)} pick={() => pick(kind)} />
    ))}
  >
    {(kind) => <Result key={kind} name={sentence(kind)} label={kinds.includes(kind) ? '' : 'New'} pick={() => pick(kind)} />}
  </Search>
)

export function Target({ category, goal, close }: { category: string | undefined; goal: number | undefined; close: () => void }) {
  const first = monthly(today()).from
  const since = useTargets().data?.since
  const starts = Array.from({ length: settings.target.months }, (_, index) => move(first, -index - 1, 'month')).filter((start) => since && since <= start)
  const past = sides(useCharges(move(first, -settings.target.months, 'month'), move(first, -1, 'day')).data ?? []).out.filter(
    (row) => (!category || row.category === category) && row.day >= (starts.at(-1) ?? first),
  )
  const average = starts.length ? sum(past) / starts.length : undefined
  const [typed, setTyped] = useState<number | null>()
  const title = category ? sentence(category) : 'Target'
  const usual = average !== undefined && <Total label={`${starts.length} month average`} amount={average} />
  const put = (amount: number) => () => parseResponse(api.targets.$put({ json: { category: category ?? null, amount } }))
  const edit = useEdit('targets')
  const finish = useEdit('targets', close)
  if (goal !== undefined)
    return (
      <>
        <Heading title={title} />
        <Stack>
          <Value label="A month" amount={goal} save={(amount) => edit(put(amount), put(goal))} />
          {usual}
          <Remove pick={() => finish(put(0), put(goal))} />
        </Stack>
      </>
    )

  const amount = typed === undefined ? (average ?? null) : typed
  return (
    <Form title={title} save={() => finish(put(amount ?? 0), put(0))}>
      <Value label="A month" amount={amount} change={setTyped} />
      {usual}
      <Button type="submit">Save</Button>
    </Form>
  )
}

export function Linked({ rows, heading, close }: { rows: Joined[]; heading: string; close: () => void }) {
  const [picked, setPicked] = useState<string>()
  const edit = useEdit('charges')
  const shown = rows.filter(({ id }) => !picked || id === picked)
  const alone = shown.length === 1
  const unlink = () => {
    close()
    const { day, id } = shown[0]!.other
    return day ? edit(answer(shown, null), answer(shown, true)) : edit(partner(shown, null), partner(shown, id))
  }

  return (
    <>
      <Heading title={`${rows[0]?.came ? 'From' : 'To'} ${rows[0]?.other.account ?? ''}`} back={picked ? () => setPicked(undefined) : undefined} />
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
  const edit = useEdit('charges')
  const finish = useEdit('charges', close)
  const change = (json: { hidden?: boolean; label?: string }) => () => parseResponse(api.streams.$put({ json: { id: stream.id, ...json } }))
  const logo = useLogo({ id: stream.group, name: stream.name, site: stream.site, image: stream.image, list: 'charges' })
  const ids = stream.paid.map(({ id }) => id)
  const sort = useSort(stream, (rule) => edit(() => put(ids, rule), () => restore(stream.paid, ({ own }) => own), () => scope(ids.length)))
  if (logo.search || sort.search) return logo.search || sort.search

  return (
    <>
      <Heading title={stream.name} />
      <Stack>
        <Name value={stream.label} hint={(stream.label && stream.paid[0]?.memo) || stream.name} save={(label) => edit(change({ label }), change({ label: stream.label ?? '' }))} />
        {logo.field}
        {sort.fields}
        <div>
          <Fact faint label="From">
            {stream.account} {stream.mask && <Mask bank={stream.bank} mask={stream.mask} />}
          </Fact>
          <Fact faint label="Every">
            <Pill>{label(stream.frequency)}</Pill>
          </Fact>
          {stream.next && <Fact faint label="Next">{short(stream.next)}</Fact>}
          <Fact faint label="Usually">
            <Money amount={Math.abs(stream.average)} />
          </Fact>
        </div>
        <Section name="Paid" amount={Math.abs(sum(stream.paid))}>
          <Group>
            {stream.paid.map((row) => (
              <Entry key={row.id} row={{ ...stream, ...row, amount: Math.abs(row.amount) }} />
            ))}
          </Group>
        </Section>
        <Remove pick={() => finish(change({ hidden: !stream.hidden }), change({ hidden: stream.hidden }))} label={stream.hidden ? 'Recurring' : 'Not recurring'} />
      </Stack>
    </>
  )
}
