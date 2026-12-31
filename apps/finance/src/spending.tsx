import * as stylex from '@stylexjs/stylex'
import { Button } from '@salad/ui/button'
import { Drawer, Foot } from '@salad/ui/drawer'
import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import { space } from '@salad/ui/tokens.stylex'
import { useState, type ReactNode } from 'react'
import { Categories, Split } from './categories'
import { useCharges, useStreams, useTargets } from './client'
import { days, monthly, short, slots, titled, weekday } from './dates'
import { Filter, type View } from './filter'
import { bills, bunch, each, joined, kinds, label, running, sides, sum, type Charge, type Kind } from './flows'
import { useFold, type Fold } from './fold'
import { Group, List, Mask, Pair, Pending, Row, Section, Track } from './list'
import { Manage } from './manage'
import { Meter } from './meter'
import { money } from './money'
import { Flows } from './picture'
import { route, useGo, usePeriod } from './route'
import { Linked, Rule, Target } from './rules'
import { settings } from './settings'
import { Change, Time } from './time'
import { type Bank, Chip, Chips, Head, Lost, Main, Side } from './view'

type Open = { open: boolean; kind: 'target' | 'merchant' | 'charge' | 'manage' | 'pair'; ids: string[]; from?: { group: string; ids: string[] } | undefined }

const { Category } = settings.views

export function Spending({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const go = useGo()
  const [find, setFind] = useState('')
  const [panel, setPanel] = useState<Open>({ open: false, kind: 'target', ids: [] })
  const targets = useTargets()
  const goals = targets.data
  const time = usePeriod(goals?.since)
  const { span, now, from, to, day: single, before, grid, daily, leap } = time
  const day = single ?? (search.day && search.day >= from && search.day <= to ? search.day : undefined)
  const fold = useFold(Boolean(day || find))
  const view = search.view ?? Category
  const billed = monthly(to < now ? to : now)
  const read = useCharges(from, to)
  const charges = read.data
  const older = sides(useCharges((before ?? { from }).from, (before ?? { to }).to).data ?? []).out
  const budgeted = sides(useCharges(billed.from, billed.to).data ?? []).out
  const streams = useStreams().data ?? []
  if (!goals || !charges) return <Lost reads={[targets, read]} />

  const keys = slots(from, to)
  const all = sides(charges)
  const category = all.out.some((row) => row.category === search.category) ? search.category : undefined
  const scoped = (rows: Charge[]) => (category ? rows.filter((row) => row.category === category) : rows)
  const picked = (rows: Charge[]) => (day ? rows.filter((row) => row.day === day) : rows)
  const out = scoped(all.out)
  const listed = picked(out)
  const edge = [now, charges[0]?.day ?? ''].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const coming = category ? [] : bills(streams, from, daily ? grid.at(-1)! : to).due.filter(({ amount }) => amount > 0)
  const goal = (key: string | undefined) => goals.targets.find((target) => target.category === (key ?? null))?.amount
  const budget = goal(category)
  const left = (budget ?? 0) - sum(scoped(budgeted))
  const past = before ? running(each(scoped(older), slots(before.from, before.to))) : []
  const prior = past[Math.min(reach, past.length) - 1] ?? 0
  const pick = (key: string) => {
    if (key.length < now.length) return leap(key)
    return single ? go({ at: key }) : go({ day: key === day ? undefined : key })
  }
  const named = ({ name, account, other }: Charge) => (other?.linked ? `${account} ${other.account}` : name).toLowerCase()
  const found = (rows: Charge[]) => (find ? rows.filter((row) => named(row).includes(find.toLowerCase())) : rows)
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const show = (kind: Open['kind'], ids: string[] = [], from?: Open['from']) => setPanel({ open: true, kind, ids, from })
  const { kind: showing, ids: chosen, from: origin } = panel
  const sided = [...all.out, ...all.in, ...all.moved]
  const shown = chosen.flatMap((id) => sided.find((row) => row.id === id) ?? [])
  const live = showing === 'target' || shown.length > 0
  const panels: Record<Open['kind'], () => ReactNode> = {
    target: () => <Target key={category} category={category} goal={budget} close={close} />,
    charge: () =>
      shown.map((row) => {
        const rest = origin?.ids.filter((id) => id !== row.id || row.group === origin.group) ?? []
        return <Rule key={row.id} heading={titled({ from: row.day, to: row.day })} rows={[row]} back={rest.length ? () => show('merchant', rest) : undefined} />
      }),
    merchant: () => (
      <Rule key={chosen[0]} heading={titled({ from, to })} rows={shown} show={(id) => show('charge', [id], { group: shown[0]!.group, ids: chosen })}>
        {shown.length > 1 && (
          <Foot>
            <Button look="line" onClick={() => show('manage', chosen, { group: shown[0]!.group, ids: chosen })}>
              Manage
            </Button>
          </Foot>
        )}
      </Rule>
    ),
    pair: () => <Linked key={chosen[0]} rows={joined(shown, true)} heading={titled({ from, to })} close={close} />,
    manage: () => <Manage key={chosen[0]} heading={titled({ from, to })} rows={shown} back={origin && ((ids) => show('merchant', ids))} close={close} />,
  }

  return (
    <>
      <Main>
        <Head amount={sum(listed)} />
        <Time
          time={time}
          change={!day && prior > 0 && <Change change={sum(out) - prior} base={prior} good={sum(out) <= prior} />}
          picked={day}
          pick={pick}
          cell={(key) => {
            const amount = sum(out.filter((row) => row.day.startsWith(key)))
            return { size: Math.max(amount, 0), text: amount ? money(amount) : undefined, due: sum(coming.filter((bill) => bill.day.startsWith(key))) }
          }}
        >
          <Flows
            keys={keys}
            reach={reach}
            went={each(out, keys)}
            came={category ? [] : each(all.in, keys)}
            due={each(coming, keys)}
            past={past.slice(0, keys.length)}
            target={span === settings.span ? budget : undefined}
            before={before}
            day={day}
            pick={pick}
          />
        </Time>
      </Main>
      <Side bank={bank}>
        <Filter
          view={view}
          find={find}
          hint="Find a charge"
          change={setFind}
          lead={
            budget === undefined ? (
              <Button look="line" onClick={() => show('target')} style={styles.wide}>
                Set a target
              </Button>
            ) : (
              <Meter
                main={{ amount: Math.abs(left), word: left < 0 ? 'over' : 'left' }}
                aside={!category && billed.to >= now && left > 0 && { amount: left / days(now, billed.to).length, word: 'a day' }}
                whole={budget}
                share={1 - left / budget}
                pick={() => show('target')}
              />
            )
          }
        >
          {((day && !single) || category) && (
            <Chips>
              {day && !single && (
                <Chip clear={() => go({ day: undefined })}>
                  {weekday(day)} {short(day)}
                </Chip>
              )}
              {category && <Chip clear={() => go({ category: undefined })}>{label(category)}</Chip>}
            </Chips>
          )}
        </Filter>
        <Ledger
          rows={{ out: found(view === Category ? picked(all.out) : listed), in: found(picked(all.in)), moved: found(picked(all.moved)) }}
          parts={bunch(picked(all.out), (row) => row.category)}
          category={category}
          view={view}
          fold={fold}
          note={(key) => !day && goal(key) !== undefined && <Track share={sum(budgeted.filter((row) => row.category === key)) / goal(key)!} />}
          focus={(key) => go({ category: key === category ? undefined : key })}
          show={show}
        />
      </Side>
      <Drawer open={panel.open && live} close={close}>
        {live && panels[showing]()}
      </Drawer>
    </>
  )
}

const card = ({ pending, bank, mask }: Charge) => (pending ? <Pending /> : mask && <Mask bank={bank} mask={mask} />)

function Ledger({
  rows,
  parts,
  category,
  view,
  fold,
  note,
  focus,
  show,
}: {
  rows: Record<Kind['key'], Charge[]>
  parts: { key: string; amount: number }[]
  category: string | undefined
  view: View
  fold: Fold
  note: (key: string) => ReactNode
  focus: (key: string) => void
  show: (kind: Open['kind'], ids: string[]) => void
}) {
  const shops = (kind: Kind, found: Charge[]) =>
    bunch(found, (row) => row.group).map(({ key, rows: [first, ...more], amount }) => (
      <Row
        key={key}
        image={[first, ...more].find((row) => row?.image)?.image}
        name={first!.name}
        sub={<span {...stylex.props(tones.soft)}>{short(first!.day)}</span>}
        digits={more.length ? <Pill>{more.length + 1} {kind.word}</Pill> : card(first!)}
        amount={amount}
        tone={!more.length && first!.pending ? 'quiet' : kind.row}
        pick={() => show('merchant', [first!, ...more].map(({ id }) => id))}
      />
    ))
  const lists = {
    category: (kind: Kind, found: Charge[]) => (
      <Categories kind={kind} rows={found} parts={parts} category={category} fold={fold} note={note}>
        {(rows) => shops(kind, rows)}
      </Categories>
    ),
    merchant: (kind: Kind, found: Charge[]) => <Group>{shops(kind, found)}</Group>,
    day: (kind: Kind, found: Charge[]) =>
      bunch(found, (row) => row.day)
        .toSorted((a, b) => b.key.localeCompare(a.key))
        .map(({ key, rows, amount }) => (
          <Group key={key} name={`${weekday(key)} ${short(key)}`} amount={amount}>
            {rows.map((row) => (
              <Row
                key={row.id}
                image={row.image}
                name={row.name}
                sub={label(row.kind === settings.uncategorized ? row.category : row.kind)}
                digits={card(row)}
                amount={row.amount}
                tone={row.pending ? 'quiet' : kind.row}
                pick={() => show('charge', [row.id])}
              />
            ))}
          </Group>
        )),
  }

  const waiting = joined([...rows.out, ...rows.moved], false)
  const rest = rows.moved.filter(({ other }) => !other?.linked)
  const pairs = joined(rows.moved, true)

  return (
    <List>
      <Split parts={parts} category={category} focus={focus} />
      {kinds.map((kind) => (
        <Section
          key={kind.key}
          name={kind.name}
          amount={sum(kind.key === 'out' && category ? rows.out.filter((row) => row.category === category) : rows[kind.key])}
          tone={kind.closed ? 'quiet' : 'ink'}
          dim={Boolean(category) && kind.key !== 'out'}
          note={kind.closed && waiting.length > 0 && <Pill tone="accent">{waiting.length} to link</Pill>}
          {...fold(kind.key, !kind.closed)}
        >
          {kind.closed && (waiting.length > 0 || rest.length > 1) && (
            <div {...stylex.props(styles.manage)}>
              <Button look="line" onClick={() => show('manage', [...new Set([...waiting, ...rest])].map(({ id }) => id))}>
                Manage
              </Button>
            </div>
          )}
          {kind.closed && pairs.length > 0 && (
            <Group name="Between accounts" amount={sum(pairs)} {...fold('pairs', true)}>
              {bunch(pairs, ({ account, mask, other, came }) => [account, mask, other.account, other.mask, came].join()).map(({ key, rows }) => (
                <Pair key={key} rows={rows} pick={() => show('pair', rows.map(({ id }) => id))} />
              ))}
            </Group>
          )}
          {lists[view](kind, kind.closed ? rest : rows[kind.key])}
        </Section>
      ))}
    </List>
  )
}

const styles = stylex.create({
  manage: {
    gridColumn: '1 / -1',
    display: 'grid',
    padding: space.large,
  },
  wide: {
    flexGrow: 1,
    minWidth: 0,
  },
})
