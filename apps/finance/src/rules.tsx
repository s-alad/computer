import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Heading } from '@salad/ui/drawer'
import { Fact } from '@salad/ui/fact'
import { Field, Fields, Select, TextEdit } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, useCategories, useCharges, useEdit, useTargets } from './client'
import { monthly, move, short, titled, today } from './dates'
import { label, sentence, sides, sum, type Charge, type Stream } from './flows'
import { Form, Remove, Stack, Total, Value } from './form'
import { Entry, Group, Mask, Section } from './list'
import { useLogo } from './logo'
import { money } from './money'
import { settings } from './settings'

const Name = ({ value, hint, save }: { value: string | null; hint: string; save: (label: string) => void }) => (
  <Field label="Name">
    <TextEdit optional value={value ?? ''} placeholder={hint} maxLength={settings.name.long} save={save} />
  </Field>
)

export function Rule({ rows, heading, merchant, back, show }: { rows: Charge[]; heading: string; merchant: boolean; back: (() => void) | undefined; show: (id: string) => void }) {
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
      <Heading title={first.name} back={back} />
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
        <Section name={merchant ? heading : titled({ from: first.day, to: first.day })} amount={sum(rows)}>
          <Group>
            {rows.map((row) => (
              <Entry key={row.id} row={row} card={!merchant} pick={merchant ? () => show(row.id) : undefined} />
            ))}
          </Group>
        </Section>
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
            {stream.account} {stream.mask && <Mask bank={stream.bank} mask={stream.mask} />}
          </Fact>
          <Fact faint label="Every">
            <Pill>{label(stream.frequency)}</Pill>
          </Fact>
          {stream.next && <Fact faint label="Next">{short(stream.next)}</Fact>}
          <Fact faint label="Usually">{money(Math.abs(stream.average))}</Fact>
        </div>
        <Section name="Paid" amount={Math.abs(sum(stream.paid))}>
          <Group>
            {stream.paid.map((row) => (
              <Entry key={row.id} row={{ ...stream, ...row, amount: Math.abs(row.amount) }} />
            ))}
          </Group>
        </Section>
        <Remove pick={() => finish(put({ hidden: !stream.hidden }), put({ hidden: stream.hidden }))} label={stream.hidden ? 'Recurring' : 'Not recurring'} />
      </Stack>
    </>
  )
}
