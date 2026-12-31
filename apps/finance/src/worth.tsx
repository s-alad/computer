import * as stylex from '@stylexjs/stylex'
import { Button } from '@salad/ui/button'
import { Choices } from '@salad/ui/choice'
import { Note } from '@salad/ui/field'
import { Icon } from '@salad/ui/icon'
import { colors, lines, space } from '@salad/ui/tokens.stylex'
import { useState } from 'react'
import { Breakdown } from './breakdown'
import { useAccounts, useFresh, useHistory, useHoldings } from './client'
import { ago } from './dates'
import { Filter } from './filter'
import { facets, has, narrow, useFilters } from './filters'
import { daily, sum } from './flows'
import { opened, pieces, things, type Account } from './groups'
import { History, type Point } from './history'
import { Blocks } from './map'
import { Panel, type Asset } from './panel'
import { settings } from './settings'
import { Stock } from './stock'
import { type Bank, Head, Lost, Main, Pinned, Side } from './view'

export function Worth({ bank }: { bank: Bank }) {
  const { on, only } = useFilters()
  const [panel, setPanel] = useState<{ open: boolean; asset?: Asset; thing?: string }>({ open: false })
  const [read, setRead] = useState<Point>()
  const [banked, setBanked] = useState(localStorage.getItem('banked') === 'true')
  const [order, setOrder] = useState(() => (localStorage.getItem('order') ?? settings.order).split(',').filter((key) => key in settings.sorts))
  const fresh = useFresh()
  const accounts = useAccounts()
  const history = useHistory()
  const holdings = useHoldings()
  if (!accounts.data || !history.data || !holdings.data) return <Lost reads={[accounts, history, holdings]} />
  const expired = fresh.data ?? []
  const rows = accounts.data.map((row) => ({
    ...row,
    late: expired.some(({ connection }) => connection === row.connection) ? ago(Date.parse(row.synced ?? '')) : undefined,
  }))
  const facts = rows.map((asset) => {
    const { id, type, institution, name, mask, image, amount } = asset
    return { asset, category: type, card: id, group: institution ?? name, name: institution ?? name, account: name, mask, bank: image, image, amount }
  })
  const { loose, kept, shown } = narrow(facts, on)
  const parts = pieces(rows)
  const sizes = pieces(loose.map(({ asset }) => asset))
  const bar = parts.map((part) => ({ ...part, amount: sizes.find(({ value }) => value === part.value)?.amount ?? 0 }))
  const inside = opened(holdings.data)
  const thing = panel.thing ? rows.flatMap(inside).filter(({ bundle }) => bundle === panel.thing).toSorted((a, b) => b.amount - a.amount) : []
  const show = (some: Account[]) => setPanel({ open: true, ...(some.length > 1 || some[0]!.security ? { thing: some[0]!.bundle } : { asset: some[0]! }) })
  const kinds = parts
    .map((part) => ({
      ...part,
      items: things(kept.filter(({ category }) => part.value === `category:${category}`).flatMap(({ asset }) => inside(asset))).filter(({ rows, amount }) => amount >= 1 && sum(rows) > 0 === (part.tone === 'ink')),
    }))
    .filter(({ items }) => items.length)
  const map = {
    kinds: [{ key: 'all', label: 'Everything' }, ...parts.map(({ value, label }) => ({ key: value, label }))],
    kind: has(on, 'category') ? on.find((filter) => parts.some(({ value }) => value === filter)) : 'all',
    pick: (kind: string) => only('category', parts.find(({ value }) => value === kind)?.value),
    blocks: <Blocks kinds={kinds} whole={sum(rows)} enter={(kind) => only('category', kind)} open={show} read={(amount) => setRead(amount === undefined ? undefined : { day: '', amount })} />,
  }
  const points = daily(history.data.filter(({ account }) => !on.length || kept.some(({ card }) => card === account)))
  const add = (
    <Button onClick={() => setPanel({ open: true })} disabled={bank.busy}>
      <Icon name="add" small />
      Add account
    </Button>
  )

  return (
    <>
      {accounts.data.length > 0 && (
        <Main>
          <Head amount={read?.amount ?? sum(kept)} />
          {points.length > 0 && <History points={points} read={read} pick={(point) => setRead((old) => (old?.day === point?.day ? old : point))} map={map} />}
        </Main>
      )}
      <Side bank={bank}>
        {rows.length > 1 ? (
          <Filter
            hint="Bank, account or kind"
            groups={[
              { label: 'Kind', parts },
              { label: 'Bank', parts: facets(facts.filter(({ asset }) => asset.institution)).store },
              { label: 'Account', parts: facets(facts).card, late: true },
            ]}
            bar={bar}
            lead={add}
          >
            <Choices
              label="Sort"
              options={Object.entries(settings.sorts).map(([key, name]) => ({ key, label: order.length > 1 && order.includes(key) ? `${name} ${order.indexOf(key) + 1}` : name }))}
              value={order}
              change={(keys) => {
                if (!keys.length) return
                localStorage.setItem('order', keys.join())
                setOrder(keys)
              }}
            />
            <i {...stylex.props(styles.line)} />
            <Choices
              label={settings.banked}
              options={[{ key: 'banked', label: settings.banked }]}
              value={banked ? ['banked'] : []}
              change={({ length }) => {
                localStorage.setItem('banked', String(length > 0))
                setBanked(length > 0)
              }}
            />
          </Filter>
        ) : (
          <Pinned>{add}</Pinned>
        )}
        {rows.length > 0 && (
          <Breakdown
            accounts={shown.map(({ asset }) => asset)}
            kept={kept.map(({ asset }) => asset)}
            parts={parts}
            whole={bar.filter(({ amount }) => amount > 0).length > 1 ? sum(bar) : 0}
            on={on}
            order={order}
            banked={banked}
            inside={inside}
            edit={(account) => show([account])}
          />
        )}
        {on.length > 0 && !shown.length && <Note>{settings.notes.empty}</Note>}
      </Side>
      <Panel
        open={panel.open}
        asset={accounts.data.find(({ id }) => id === panel.asset?.id) ?? panel.asset}
        assets={accounts.data}
        bank={() => {
          setPanel({ open: false })
          bank.start()
        }}
        back={panel.thing ? () => setPanel({ open: true, thing: panel.thing! }) : undefined}
        close={() => setPanel((panel) => ({ ...panel, open: false }))}
      >
        {!panel.asset && thing.length > 0 && <Stock key={panel.thing} rows={thing} whole={sum(rows)} open={(place) => setPanel({ ...panel, asset: rows.find(({ id }) => place.id.startsWith(id))! })} />}
      </Panel>
    </>
  )
}

const styles = stylex.create({
  line: {
    height: space.large,
    marginInlineStart: space.small,
    marginInlineEnd: space.medium,
    borderInlineStartWidth: lines.thin,
    borderInlineStartStyle: 'solid',
    borderInlineStartColor: colors.strong,
  },
})
