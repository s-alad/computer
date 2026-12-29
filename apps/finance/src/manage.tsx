import { Button } from '@salad/ui/button'
import { Check } from '@salad/ui/check'
import { Foot, Heading } from '@salad/ui/drawer'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useState, type ReactNode } from 'react'
import { answer, partner, saved, useAccounts, useEdit } from './client'
import { bunch, joined, piles, sum, type Charge, type Sort } from './flows'
import { Result, Search } from './form'
import { Entry, Money, Pair, Section } from './list'
import { Rule } from './rules'
import { settings } from './settings'

const many = ({ length }: Charge[], word: string) => `${length} ${word}${length > 1 ? 's' : ''}`

const place = ({ group, category, kind, counted }: Charge) => [group, category, kind, counted].join()

export function Manage({
  rows,
  heading,
  categories,
  back,
  close,
}: {
  rows: Charge[]
  heading: string
  categories: Sort[]
  back: ((ids: string[]) => void) | undefined
  close: () => void
}) {
  const [places] = useState(() => new Map(rows.map((row) => [row.id, place(row)])))
  const [ids, setIds] = useState<string[]>([])
  const [editing, setEditing] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const edit = useEdit('charges')
  const left = rows.filter((row) => places.get(row.id) === place(row) && !row.other?.linked)
  const picked = (editing ? rows : left).filter(({ id }) => ids.includes(id))
  const done = () => {
    if (left.every(({ id }) => ids.includes(id))) return close()
    setIds([])
    setEditing(false)
  }

  if (editing)
    return (
      <Rule rows={picked} categories={categories} title={`${picked.length} picked`} heading="Picked" back={() => (left.length ? setEditing(false) : close())}>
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
  const groups = bunch(others, ({ group }) => group).flatMap(({ rows }) => piles(rows))
  const loose = others.filter((row) => !groups.flat().includes(row))
  const counted = others.some(({ counted }) => counted)
  const linking = joined(picked, false)
  const editable = linking.length ? [] : picked
  const link = (linked: boolean) => {
    void edit(answer(linking, linked), answer(linking, null))
    if (linked && !others.length && linking.length === matched.length) return close()
    setIds([])
  }
  const check = (rows: Charge[], children: ReactNode) => {
    const mine = rows.map(({ id }) => id)
    const on = mine.filter((id) => ids.includes(id)).length
    const others = picked.filter((row) => !rows.includes(row) && !row.other === !rows[0]!.other).map(({ id }) => id)
    return (
      <Check key={mine[0]} on={on === mine.length} part={on > 0} change={() => setIds(on === mine.length ? others : [...others, ...mine])}>
        {children}
      </Check>
    )
  }

  return (
    <>
      <Heading title="Manage" back={back && (() => back(left.map(({ id }) => id)))} />
      {matched.length > 0 && (
        <div {...stylex.props(styles.matched)}>
          <Section name={linking.length ? `${linking.length} picked` : many(matched, 'possible link')} amount={sum(linking.length ? linking : matched)}>
            {matched.map((row) => (
              <div key={row.id} {...stylex.props(styles.group, styles.loose)}>
                {check([row], <Pair worded rows={[row]} />)}
              </div>
            ))}
          </Section>
        </div>
      )}
      {others.length > 0 && (
        <Section name={editable.length ? `${editable.length} picked` : matched.length ? many(others, 'other') : heading} amount={sum(editable.length ? editable : others)}>
          {groups.map((group) => (
            <div key={group[0]!.id} {...stylex.props(styles.group)}>
              {check(
                group,
                <span {...stylex.props(looks.inline, styles.head)}>
                  <span {...stylex.props(text.action, tones.ink)}>{group.length} similar</span>
                  <span {...stylex.props(text.figure)}>
                    <Money amount={sum(group)} />
                  </span>
                </span>,
              )}
              <div {...stylex.props(styles.tree)}>
                {group.map((row) => (
                  <div key={row.id} {...stylex.props(styles.branch)}>
                    {check([row], <Entry row={row} />)}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {loose.length > 0 && <div {...stylex.props(styles.group, styles.loose)}>{loose.map((row) => check([row], <Entry row={row} />))}</div>}
        </Section>
      )}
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
    <Result key={id} picture={image ? saved(image) : undefined} name={name} label={mask ? `··${mask}` : ''} pick={() => pick(id)} />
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
  answers: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: space.small,
  },
  group: {
    gridColumn: '1 / -1',
    paddingBottom: space.small,
    boxShadow: `inset 0 ${lines.thin} 0 ${colors.band}`,
  },
  loose: { paddingTop: space.small },
  tree: { paddingInlineStart: space.wide },
  branch: {
    position: 'relative',
    '::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      bottom: { default: 0, ':last-child': '50%' },
      insetInlineStart: 0,
      width: lines.thin,
      backgroundColor: colors.strong,
    },
    '::after': {
      content: '""',
      position: 'absolute',
      top: '50%',
      insetInlineStart: 0,
      width: space.medium,
      height: lines.thin,
      backgroundColor: colors.strong,
    },
  },
  head: {
    justifyContent: 'space-between',
    width: '100%',
    height: heights.medium,
  },
})
