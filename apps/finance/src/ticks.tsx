import { Check } from '@salad/ui/check'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { bunch, piles, sum, type Charge } from './flows'
import { Entry, Money, Section } from './list'

export function Ticks({ rows, ids, heading, set }: { rows: Charge[]; ids: string[]; heading: string; set: (ids: string[]) => void }) {
  const groups = bunch(rows, ({ group }) => group).flatMap(({ rows }) => piles(rows))
  const loose = rows.filter((row) => !groups.flat().includes(row))
  const picked = rows.filter(({ id }) => ids.includes(id))
  const check = (some: Charge[], children: ReactNode) => {
    const on = some.filter((row) => picked.includes(row)).length
    const rest = picked.filter((row) => !some.includes(row))
    return (
      <Check key={some[0]!.id} on={on === some.length} part={on > 0} change={() => set((on === some.length ? rest : [...rest, ...some]).map(({ id }) => id))}>
        {children}
      </Check>
    )
  }

  return (
    <Section name={picked.length ? `${picked.length} picked` : heading} amount={sum(picked.length ? picked : rows)}>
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
              <div key={row.id} {...stylex.props(looks.branch)}>
                {check([row], <Entry row={row} />)}
              </div>
            ))}
          </div>
        </div>
      ))}
      {loose.length > 0 && <div {...stylex.props(styles.group, styles.loose)}>{loose.map((row) => check([row], <Entry row={row} />))}</div>}
    </Section>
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
  head: {
    justifyContent: 'space-between',
    width: '100%',
    height: heights.medium,
  },
})
