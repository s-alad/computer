import * as stylex from '@stylexjs/stylex'
import { Fold } from '@salad/ui/fold'
import { looks, text } from '@salad/ui/styles'
import { useState } from 'react'
import { Breakdown } from './breakdown'
import { useAccounts, useFresh, useHistory } from './client'
import { ago } from './dates'
import { sum } from './flows'
import { History, type Point } from './history'
import { Panel, type Asset } from './panel'
import { route, useGo } from './route'
import { settings } from './settings'
import { styles as shared } from './shared'
import { Choice, Choices, Head, Main, Pinned, Side, Sort, Tools, type Bank } from './view'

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
            <button onClick={() => setPanel({ open: true })} disabled={bank.busy} {...stylex.props(text.action, looks.plain, looks.inline, shared.action, styles.wide)}>
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 4v16M4 12h16" />
              </svg>
              Add account
            </button>
            {accounts.data.length > 1 && <Sort open={sorting} toggle={() => setSorting(!sorting)} />}
          </Tools>
          <Fold open={sorting}>
            <Choices>
              {Object.entries(settings.sorts).map(([key, name]) => (
                <Choice
                  key={key}
                  on={order.includes(key)}
                  pick={() => {
                    const next = order.includes(key) ? order.filter((item) => item !== key) : [...order, key]
                    if (!next.length) return
                    localStorage.setItem('order', next.join())
                    setOrder(next)
                  }}
                >
                  {name}
                  {order.length > 1 && order.includes(key) && <span>{order.indexOf(key) + 1}</span>}
                </Choice>
              ))}
              <Choice
                on={banked}
                pick={() => {
                  localStorage.setItem('banked', String(!banked))
                  setBanked(!banked)
                }}
              >
                {settings.banked}
              </Choice>
            </Choices>
          </Fold>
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
        asset={panel.asset}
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
