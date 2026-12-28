import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Heading } from '@salad/ui/drawer'
import { Fact } from '@salad/ui/fact'
import { Field, Fields, Select, TextEdit } from '@salad/ui/field'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, useCategories, useCharges, useEdit, useTargets } from './client'
import { monthly, move, short, today } from './dates'
import { label, sentence, sides, sum, type Charge, type Stream } from './flows'
import { Form, Remove, Stack, Total, Value } from './form'
import { Mask, Row } from './list'
import { useLogo } from './logo'
import { money } from './money'
import { settings } from './settings'

const Name = ({ value, hint, save }: { value: string | null; hint: string; save: (label: string) => void }) => (
  <Field label="Name">
    <TextEdit optional value={value ?? ''} placeholder={hint} maxLength={settings.name.long} save={save} />
  </Field>
)

export function Rule({ rows, heading, merchant, show }: { rows: Charge[]; heading: string; merchant: boolean; show: (id: string) => void }) {
  const [first] = rows
  const categories = useCategories().data ?? []
  const ruled = merchant && rows.every((row) => row.group === row.merchant)
  const edit = useEdit('charges')
  const drawn = rows.find(({ site }) => site)
  const logo = useLogo({ id: first?.group ?? '', name: first?.name ?? '', site: drawn?.site, image: drawn?.image, list: 'charges' })
  if (!first) return null
  if (logo.search) return logo.search

  const put = (rule: (row: Charge) => { category?: string; counted?: boolean; label?: string }) => () =>
    ruled
      ? parseResponse(api.merchants.$put({ json: { id: first.merchant, ...rule(first) } }))
      : Promise.all(rows.map((row) => parseResponse(api.charges.$put({ json: { id: row.id, ...rule(row) } }))))

  return (
    <>
      <Heading title={first.name} />
      <Stack>
        {!merchant && <Name value={first.label} hint={first.memo ?? first.name} save={(label) => edit(put(() => ({ label })), put(({ label }) => ({ label: label ?? '' })))} />}
        {logo.field}
        <Field label="Category">
          <Select value={first.category} onChange={({ target: { value: category } }) => edit(put(() => ({ category })), put(({ category }) => ({ category })))}>
            {[...new Set([first.category, ...categories])].map((name) => (
              <option key={name} value={name}>
                {sentence(name)}
              </option>
            ))}
          </Select>
        </Field>
        <Fields label="Counts as">
          <Choice
            label="Counts as"
            options={[
              { key: 'true', label: first.category === settings.income ? 'Income' : 'Spending' },
              { key: 'false', label: 'Not counted' },
            ]}
            value={String(first.counted)}
            change={(key) => edit(put(() => ({ counted: key === 'true' })), put(({ counted }) => ({ counted })))}
          />
        </Fields>
        <div>
          <Total label={heading} amount={sum(rows)} />
          {rows.map(({ id, day, memo, name, bank, account, mask, amount }) => (
            <Row
              key={id}
              bare
              name={memo ?? name}
              sub={[short(day), bank, account].filter(Boolean).join(' ')}
              digits={mask && <Mask mask={mask} />}
              amount={amount}
              {...(merchant && { pick: () => show(id) })}
            />
          ))}
        </div>
      </Stack>
    </>
  )
}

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

export function Billing({ stream, close }: { stream: Stream; close: () => void }) {
  const edit = useEdit('streams')
  const finish = useEdit('streams', close)
  const put = (json: { hidden?: boolean; label?: string }) => () => parseResponse(api.streams.$put({ json: { id: stream.id, ...json } }))
  const logo = useLogo({ id: stream.group, name: stream.name, site: stream.site, image: stream.image, list: 'streams' })
  if (logo.search) return logo.search

  return (
    <>
      <Heading title={stream.name} />
      <Stack>
        <Name value={stream.label} hint={stream.paid[0]?.memo ?? stream.name} save={(label) => edit(put({ label }), put({ label: stream.label ?? '' }))} />
        {logo.field}
        <div>
          <Fact faint label="From">
            {[stream.bank, stream.account].filter(Boolean).join(' ')} {stream.mask && <Mask mask={stream.mask} />}
          </Fact>
          <Fact faint label="Every">{label(stream.frequency)}</Fact>
          {stream.next && <Fact faint label="Next">{short(stream.next)}</Fact>}
          <Fact faint label="Usually">{money(Math.abs(stream.average))}</Fact>
        </div>
        <div>
          <Total label="Paid" amount={Math.abs(sum(stream.paid))} />
          {stream.paid.map(({ id, day, amount, memo }) => (
            <Row key={id} bare name={memo ?? stream.name} sub={short(day)} amount={Math.abs(amount)} />
          ))}
        </div>
        <Remove pick={() => finish(put({ hidden: !stream.hidden }), put({ hidden: stream.hidden }))} label={stream.hidden ? 'Recurring' : 'Not recurring'} />
      </Stack>
    </>
  )
}
