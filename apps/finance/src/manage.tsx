import { Button } from '@salad/ui/button'
import { Check } from '@salad/ui/check'
import { Foot, Heading } from '@salad/ui/drawer'
import { colors, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useState } from 'react'
import { answer, partner, saved, useAccounts, useEdit } from './client'
import { joined, sum, type Charge } from './flows'
import { Result, Search } from './form'
import { Mask, Pair, Section } from './list'
import { Rule } from './rules'
import { settings } from './settings'
import { Ticks } from './ticks'

const many = ({ length }: Charge[], word: string) => `${length} ${word}${length > 1 ? 's' : ''}`

const place = ({ group, category, kind, counted }: Charge) => [group, category, kind, counted].join()

export function Manage({
  rows,
  heading,
  close,
}: {
  rows: Charge[]
  heading: string
  close: () => void
}) {
  const [places] = useState(() => new Map(rows.map((row) => [row.id, place(row)])))
  const [ids, setIds] = useState<string[]>([])
  const [editing, setEditing] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const edit = useEdit()
  const left = rows.filter((row) => places.get(row.id) === place(row) && !row.other?.linked)
  const picked = (editing ? rows : left).filter(({ id }) => ids.includes(id))
  const done = () => {
    if (left.every(({ id }) => ids.includes(id))) return close()
    setIds([])
    setEditing(false)
  }

  if (editing && picked.length > 0)
    return (
      <Rule rows={picked} heading={heading} back={() => (left.length ? setEditing(false) : close())}>
        <Foot>
          <Button onClick={done}>Done</Button>
        </Foot>
      </Rule>
    )

  if (choosing)
    return (
      <Accounts
        rows={picked}
        back={() => setChoosing(false)}
        pick={(id) => {
          void edit(partner(picked, id), partner(picked, null))
          if (picked.length === left.length) return close()
          setIds([])
          setChoosing(false)
        }}
      />
    )

  const matched = joined(left, false)
  const others = left.filter(({ id }) => !matched.some((row) => row.id === id || row.other.id === id))
  const counted = others.some(({ counted }) => counted)
  const linking = joined(picked, false)
  const link = (linked: boolean) => {
    void edit(answer(linking, linked), answer(linking, null))
    if (linked && !others.length && linking.length === matched.length) return close()
    setIds([])
  }

  return (
    <>
      <Heading title="Not counted" />
      {matched.length > 0 && (
        <div {...stylex.props(styles.matched)}>
          <Section name={linking.length ? `${linking.length} picked` : many(matched, 'possible link')} amount={sum(linking.length ? linking : matched)}>
            {matched.map((row) => (
              <div key={row.id} {...stylex.props(styles.match)}>
                <Check on={linking.some(({ id }) => id === row.id)} change={() => setIds(linking.map(({ id }) => id).filter((id) => id !== row.id).concat(ids.includes(row.id) ? [] : row.id))}>
                  <Pair worded rows={[row]} />
                </Check>
              </div>
            ))}
          </Section>
        </div>
      )}
      {others.length > 0 && <Ticks rows={others} ids={ids} heading={matched.length ? many(others, 'other') : heading} set={setIds} />}
      <Foot>
        {linking.length ? (
          <div {...stylex.props(styles.answers)}>
            <Button onClick={() => link(true)}>Link {linking.length}</Button>
            <Button look="line" onClick={() => link(false)}>
              Not a match
            </Button>
          </div>
        ) : (
          <div {...stylex.props(styles.answers)}>
            <Button disabled={!picked.length} onClick={() => setEditing(true)} style={counted && styles.whole}>
              Edit {picked.length || ''}
            </Button>
            {!counted && (
              <Button look="line" disabled={new Set(picked.map(({ came }) => came)).size !== 1} onClick={() => setChoosing(true)}>
                Link {picked.length || ''}
              </Button>
            )}
          </div>
        )}
      </Foot>
    </>
  )
}

function Accounts({ rows, back, pick }: { rows: Charge[]; back: () => void; pick: (id: string) => void }) {
  const accounts = (useAccounts().data ?? [])
    .filter(({ type, held }) => settings.kinds[type] && type !== settings.points.kind && !held)
    .filter(({ name, mask }) => !rows.some((row) => row.account === name && row.mask === mask))
    .map((row) => ({ ...row, title: `${row.institution ?? ''} ${row.name}` }))
    .toSorted((a, b) => a.title.localeCompare(b.title))
  const show = ({ id, name, image, mask }: (typeof accounts)[number]) => (
    <Result key={id} picture={image ? saved(image) : undefined} name={name} label={mask && <Mask mask={mask} />} pick={() => pick(id)} />
  )

  return (
    <Search
      title={rows[0]?.came ? 'Came from' : 'Sent to'}
      hint="Find an account"
      find={async (typed) => accounts.filter(({ title }) => title.toLowerCase().includes(typed.toLowerCase()))}
      back={back}
      empty={accounts.map(show)}
    >
      {show}
    </Search>
  )
}

const styles = stylex.create({
  whole: { gridColumn: '1 / -1' },
  matched: { marginBottom: space.wide },
  match: {
    gridColumn: '1 / -1',
    paddingBlock: space.small,
    boxShadow: `inset 0 ${lines.thin} 0 ${colors.band}`,
  },
  answers: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: space.small,
  },
})
