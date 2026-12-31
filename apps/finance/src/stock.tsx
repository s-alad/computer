import { Fact } from '@salad/ui/fact'
import { Pill } from '@salad/ui/pill'
import { text, tones } from '@salad/ui/styles'
import { colors, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { sum } from './flows'
import { Stack } from './form'
import { count, owned, type Account } from './groups'
import { Group, Mask, Money, Row, Section } from './list'
import { useLogo } from './logo'
import { money, portion } from './money'
import { Layer } from './picture'
import { settings } from './settings'
import { Top } from './top'

const { across, down } = settings.stock.share

export const Each = ({ rows }: { rows: Account[] }) => <Pill>{money(sum(rows) / count(rows))}</Pill>

export function Stock({ rows, whole, open }: { rows: Account[]; whole: number; open: (account: Account) => void }) {
  const { name, bundle, site, image, ticker, held, security } = rows[0]!
  const logo = useLogo({ id: bundle, name, site, image })
  const amount = sum(rows)
  const paid = rows.flatMap(({ paid }) => (typeof paid === 'number' ? { amount: paid } : []))
  if (logo.search) return logo.search

  return (
    <>
      <Top
        title={name}
        sub={ticker}
        logo={logo}
        amount={amount}
        pills={
          held !== null && (
            <>
              <Pill>{owned(rows)}</Pill>
              <Pill>{money(amount / count(rows))} each</Pill>
            </>
          )
        }
      >
        <Share share={amount / whole} />
      </Top>
      <Stack>
        <Section name={security ? 'Accounts' : 'Places'} amount={amount}>
          <Group>
            {rows.map((row) => (
              <Row
                key={row.id}
                image={security ? row.face : row.image}
                name={row.place ?? row.network ?? row.name}
                sub={row.held !== null && owned([row])}
                digits={row.mask && <Mask mask={row.mask} />}
                amount={row.amount}
                pick={() => open(row)}
              />
            ))}
          </Group>
        </Section>
        {paid.length === rows.length && (
          <div>
            <Fact faint label="Paid">
              <Money amount={sum(paid)} />
            </Fact>
            <Fact faint label={amount < sum(paid) ? 'Down' : 'Up'}>
              <Money amount={Math.abs(amount - sum(paid))} />
            </Fact>
          </div>
        )}
      </Stack>
    </>
  )
}

function Share({ share }: { share: number }) {
  const lit = Math.max(1, Math.round(share * across * down))
  const squares = (from: number, to: number) => (
    <svg viewBox={`0 0 ${across * 3 - 1} ${down * 3 - 1}`} {...stylex.props(styles.squares)}>
      <path d={Array.from({ length: to - from }, (_, index) => `M${Math.floor((from + index) / down) * 3} ${((from + index) % down) * 3}h2v2h-2z`).join('')} fill="currentColor" />
    </svg>
  )

  return (
    <div {...stylex.props(styles.share)}>
      <div {...stylex.props(styles.field)}>
        {squares(lit, across * down)}
        <Layer lit>{squares(0, lit)}</Layer>
      </div>
      <span {...stylex.props(text.note, tones.soft)}>{portion.format(share)} of your net worth</span>
    </div>
  )
}

const styles = stylex.create({
  share: {
    display: 'grid',
    gap: space.medium,
  },
  field: {
    position: 'relative',
    color: colors.faint,
  },
  squares: {
    display: 'block',
    width: '100%',
    shapeRendering: 'crispEdges',
  },
})
