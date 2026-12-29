import { Button } from '@salad/ui/button'
import { Check } from '@salad/ui/check'
import { Foot, Heading } from '@salad/ui/drawer'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useState, type ReactNode } from 'react'
import { piles, sum, type Charge, type Sort } from './flows'
import { Entry, Money, Section } from './list'
import { Rule } from './rules'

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
  back: (ids: string[]) => void
  close: () => void
}) {
  const [places] = useState(() => new Map(rows.map((row) => [row.id, place(row)])))
  const [ids, setIds] = useState<string[]>([])
  const [editing, setEditing] = useState(false)
  const left = rows.filter((row) => places.get(row.id) === place(row))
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

  const groups = piles(left)
  const loose = left.filter((row) => !groups.flat().includes(row))
  const check = (rows: Charge[], children: ReactNode) => {
    const mine = rows.map(({ id }) => id)
    const on = mine.filter((id) => ids.includes(id)).length
    const others = ids.filter((id) => !mine.includes(id))
    return (
      <Check key={mine[0]} on={on === mine.length} part={on > 0} change={() => setIds(on === mine.length ? others : [...others, ...mine])}>
        {children}
      </Check>
    )
  }

  return (
    <>
      <Heading title="Manage" back={() => back(left.map(({ id }) => id))} />
      <Section name={picked.length ? `${picked.length} picked` : heading} amount={sum(picked.length ? picked : left)}>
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
      <Foot>
        <Button disabled={!picked.length} onClick={() => setEditing(true)}>
          Edit {picked.length || ''}
        </Button>
      </Foot>
    </>
  )
}

const styles = stylex.create({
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
