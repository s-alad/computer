import { Pill } from '@salad/ui/pill'
import { text, tones } from '@salad/ui/styles'
import { colors, heights, lines, screens, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { named, uses, type Card, type Credit } from './credits'
import { move, short, today } from './dates'
import { sum } from './flows'
import { useFold } from './fold'
import { Group, Money, Row, Section, Sections } from './list'
import { Meter } from './meter'
import { settings } from './settings'
import { chart } from './theme.stylex'

const { often } = settings.perks

export const Fees = ({ back, fee, word }: { back: number; fee: number; word: string }) => (
  <div {...stylex.props(styles.fees)}>
    <Meter main={{ amount: back, word: 'credits' }} whole={fee} of={word} share={Math.min(back / fee, 1)} />
  </div>
)

const Year = ({ periods, unsure }: Credit) => (
  <span {...stylex.props(styles.year)}>
    {periods.map(({ from, state, share }) => (
      <i key={from} {...stylex.props(styles.period, states[state], state === 'now' && unsure && states.unknown)}>
        {share > 0 && <i {...stylex.props(styles.filled(`${share * 100}%`))} />}
      </i>
    ))}
  </span>
)

const Credits = ({ rows }: { rows: Credit[] }) => (
  <Group>
    {rows
      .toSorted((a, b) => a.until.localeCompare(b.until) || b.back - a.back)
      .map((row) => (
        <Row
          key={row.name}
          bare
          name={row.name}
          sub={
            <>
              <Money amount={row.left && !row.unsure ? row.left : row.value} /> {row.left && !row.unsure ? `left until ${short(row.until)}` : often[row.often]}
            </>
          }
          digits={<Year {...row} />}
          amount={row.back}
          tone={row.back ? 'soft' : 'quiet'}
        />
      ))}
  </Group>
)

export function Perks({ card: { terms, credits, others, back } }: { card: Card }) {
  const fold = useFold()
  const used = credits.filter(({ back }) => back > 0)
  const unused = credits.filter((credit) => !used.includes(credit))
  if (!terms) return null

  return (
    <>
      {terms.fee > 0 && <Fees back={back} fee={terms.fee} word="yearly fee" />}
      <Sections>
        {used.length > 0 && (
          <Section name={`Credits in ${today().slice(0, 4)}`} amount={back}>
            <Credits rows={used} />
          </Section>
        )}
        {unused.length > 0 && (
          <Section name="Unused credits" note={<Pill>{unused.length}</Pill>} {...fold('unused', false)}>
            <Credits rows={unused} />
          </Section>
        )}
        {others.length > 0 && (
          <Section name="Other benefits" note={<Pill>{others.length}</Pill>} {...fold('others', false)}>
            <Group>
              {others.map(({ name, value, frequency, inApp }) => (
                <p key={name} {...stylex.props(styles.other)}>
                  <span {...stylex.props(text.name, tones.soft)}>{named(name)}</span>
                  {inApp && value && (
                    <span {...stylex.props(text.label, tones.quiet)}>
                      {value} {often[frequency]}, in their app
                    </span>
                  )}
                </p>
              ))}
              <p {...stylex.props(text.label, tones.quiet, styles.other)}>
                Checked {short(terms.checked)} {terms.checked.slice(0, 4)}
              </p>
            </Group>
          </Section>
        )}
      </Sections>
    </>
  )
}

export function Uses({ card }: { card: Card }) {
  const rows = uses(card)
  return (
    rows.length > 0 && (
      <Section name={card.since > move(today(), -12, 'month') ? `Spent since ${short(card.since)}` : 'Spent in the past year'} amount={sum(rows)}>
        <Group>
          {rows.map(({ name, amount, earns }) => (
            <Row key={name} bare name={name} sub={earns} digits={<></>} amount={amount} />
          ))}
        </Group>
      </Section>
    )
  )
}

const states = stylex.create({
  used: {
    backgroundColor: colors.faint,
    color: colors.soft,
  },
  missed: { boxShadow: `inset 0 0 0 ${lines.thin} ${colors.strong}` },
  now: {
    boxShadow: `inset 0 0 0 ${lines.thin} ${colors.accent}`,
    color: colors.accent,
  },
  ahead: { backgroundColor: colors.faint },
  unknown: {
    backgroundImage: `radial-gradient(${colors.strong} 0.8px, transparent 1px)`,
    backgroundSize: '4px 4px',
  },
})

const styles = stylex.create({
  fees: { display: 'flex' },
  year: {
    display: 'flex',
    gap: space.hair,
    width: { default: chart.year, [screens.phone]: chart.brief },
    height: space.small,
  },
  period: {
    flexGrow: 1,
    flexBasis: 0,
  },
  filled: (width: string) => ({
    display: 'block',
    width,
    height: '100%',
    backgroundColor: 'currentColor',
  }),
  other: {
    gridColumn: '1 / -1',
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.medium,
    minHeight: heights.small,
    margin: 0,
    paddingInlineEnd: space.large,
  },
})
