import * as stylex from '@stylexjs/stylex'
import { Button } from '@salad/ui/button'
import { Choices } from '@salad/ui/choice'
import { Icon } from '@salad/ui/icon'
import { useState } from 'react'
import { Breakdown } from './breakdown'
import { useAccounts, useFresh, useHistory } from './client'
import { ago } from './dates'
import { sum } from './flows'
import { History, type Point } from './history'
import { Panel, type Asset } from './panel'
import { route, useGo } from './route'
import { settings } from './settings'
import { type Bank, Head, Main, Pinned, Side, Sort, Sorting, Tools } from './view'

export function Worth({ bank }: { bank: Bank }) {
  const { kind: focus } = route.useSearch()
  const go = useGo()
  const [panel, setPanel] = useState<{ open: boolean; asset?: Asset }>({ open: false })
  const [sorting, setSorting] = useState(false)
  const [read, setRead] = useState<Point>()
  const [banked, setBanked] = useState(localStorage.getItem('banked') === 'true')
  const [order, setOrder] = useState(() => (localStorage.getItem('order') ?? settings.order).split(',').filter((key) => key in settings.sorts))
  const fresh = useFresh()
  const accounts = useAccounts()
  const history = useHistory()
  if (!accounts.data || !history.data) return null
  const expired = fresh.data ?? []
  const rows = accounts.data.map((row) => ({
    ...row,
    late: expired.some(({ connection }) => connection === row.connection) ? ago(Date.parse(row.synced ?? '')) : undefined,
  }))
  const kind = [accounts.data, history.data].every((rows) => rows.some(({ type }) => type === focus)) ? focus : undefined
  const shown = ({ type }: { type: string }) => !kind || type === kind
  const days = history.data
    .filter(shown)
    .reduce((days, { day, amount }) => days.set(day, (days.get(day) ?? 0) + amount), new Map<string, number>())

  return (
    <>
      {accounts.data.length > 0 && (
        <Main>
          <Head amount={read?.amount ?? sum(accounts.data.filter(shown))} />
          {days.size > 0 && (
            <History points={[...days].map(([day, amount]) => ({ day, amount }))} read={read} pick={(point) => setRead((old) => (old?.day === point?.day ? old : point))} />
          )}
        </Main>
      )}
      <Side bank={bank}>
        <Pinned>
          <Tools>
            <Button onClick={() => setPanel({ open: true })} disabled={bank.busy} style={styles.wide}>
              <Icon name="add" small />
              Add account
            </Button>
            {accounts.data.length > 1 && <Sort open={sorting} toggle={() => setSorting(!sorting)} />}
          </Tools>
          <Sorting open={sorting}>
            <Choices
              boxed
              label="Sort"
              options={[
                ...Object.entries(settings.sorts).map(([key, name]) => ({
                  key,
                  label: (
                    <>
                      {name}
                      {order.length > 1 && order.includes(key) && <span>{order.indexOf(key) + 1}</span>}
                    </>
                  ),
                })),
                { key: 'banked', label: settings.banked },
              ]}
              value={banked ? [...order, 'banked'] : order}
              change={(keys) => {
                const next = keys.filter((key) => key in settings.sorts)
                if (!next.length) return
                localStorage.setItem('order', next.join())
                localStorage.setItem('banked', String(keys.includes('banked')))
                setOrder(next)
                setBanked(keys.includes('banked'))
              }}
            />
          </Sorting>
        </Pinned>
        {accounts.data.length > 0 && (
          <Breakdown
            accounts={rows}
            focus={kind}
            order={order}
            banked={banked}
            pick={(type) => go({ kind: type === kind ? undefined : type })}
            edit={(asset) => setPanel({ open: true, asset })}
          />
        )}
      </Side>
      <Panel
        open={panel.open}
        asset={accounts.data.find(({ id }) => id === panel.asset?.id) ?? panel.asset}
        assets={accounts.data}
        bank={() => {
          setPanel({ open: false })
          bank.start()
        }}
        close={() => setPanel((panel) => ({ ...panel, open: false }))}
      />
    </>
  )
}

const styles = stylex.create({
  wide: { flexGrow: 1 },
})
