import * as stylex from '@stylexjs/stylex'
import { Avatar } from '@salad/auth/avatar'
import { authClient } from '@salad/auth/client'
import { fonts } from '@salad/fonts/fonts.stylex'
import { log } from '@salad/log/client'
import { Fold } from '@salad/ui/fold'
import mark from '@salad/ui/mark.svg'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { parseResponse } from 'hono/client'
import { useEffect, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import { Breakdown } from './breakdown'
import { api } from './client'
import { Figure } from './figure'
import { History } from './history'
import { Panel, type Asset } from './panel'
import { settings } from './settings'
import { shared } from './shared'
import { chosen, colors, heights, sizes, space } from './theme.stylex'

const relative = new Intl.RelativeTimeFormat(undefined, { style: 'narrow' })

const ago = (time: number) => {
  if (!Number.isFinite(time)) return ''
  const minutes = Math.round((time - Date.now()) / 60000)
  if (minutes > -60) return relative.format(minutes, 'minute')
  return minutes > -1440 ? relative.format(Math.round(minutes / 60), 'hour') : relative.format(Math.round(minutes / 1440), 'day')
}

function App() {
  const { data: session } = authClient.useSession()

  return (
    <main {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.bar)}>
        <h1 {...stylex.props(styles.wordmark)}>
          <img src={mark} alt="" {...stylex.props(styles.mark)} />
          {location.hostname}
        </h1>
        <Avatar />
      </header>
      {session && <Worth user={session.user.id} />}
    </main>
  )
}

function Worth({ user }: { user: string }) {
  const [hidden, setHidden] = useState(localStorage.getItem('hidden') === 'true')
  const [focus, setFocus] = useState<string>()
  const [panel, setPanel] = useState<{ open: boolean; asset?: Asset }>({ open: false })
  const [sorting, setSorting] = useState(false)
  const [banked, setBanked] = useState(localStorage.getItem('banked') === 'true')
  const [order, setOrder] = useState(() => (localStorage.getItem('order') ?? settings.order).split(',').filter((key) => key in settings.sorts))
  const fresh = useQuery({ queryKey: ['fresh', user], queryFn: async () => (await api.refresh.$post()).json() })
  const accounts = useQuery({
    queryKey: ['accounts', user, fresh.dataUpdatedAt],
    queryFn: async () => (await (await api.accounts.$get()).json()).map((row) => ({ ...row, amount: Number(row.amount) })),
    placeholderData: keepPreviousData,
  })
  const history = useQuery({
    queryKey: ['history', user, accounts.dataUpdatedAt],
    queryFn: async () => {
      const { timeZone: zone } = Intl.DateTimeFormat().resolvedOptions()
      return (await parseResponse(api.history.$get({ query: { zone } }))).map((row) => ({ ...row, amount: Number(row.amount) }))
    },
    enabled: accounts.isSuccess,
    placeholderData: keepPreviousData,
  })
  const queries = useQueryClient()
  const returned = location.search.includes('oauth_state_id')
  const started = useMutation({
    mutationFn: async (connection?: string) => {
      const { token } = await parseResponse(api.link.$post({ json: { connection } }))
      localStorage.setItem('link', token)
      localStorage.setItem('repair', connection ?? '')
      return token
    },
  })
  const reload = () => {
    window.history.replaceState(null, '', location.pathname)
    return queries.invalidateQueries()
  }
  const connect = useMutation({
    mutationFn: async (json: Parameters<typeof api.connect.$post>[0]['json']) => (await api.connect.$post({ json })).status,
    onSuccess: reload,
  })
  const token = started.data ?? (returned ? localStorage.getItem('link') : null)
  const { open, ready } = usePlaidLink({
    token,
    ...(returned && { receivedRedirectUri: location.href }),
    onSuccess: (token, { institution, accounts }) => {
      if (localStorage.getItem('repair')) return void reload()
      if (token) connect.mutate({ token, bank: institution?.name ?? '', accounts: accounts.map(({ name, mask }) => ({ name, mask })) })
    },
    onEvent: (event, detail) => log.info({ action: 'plaid', message: event, detail }),
  })
  useEffect(() => {
    if (token && ready) open()
  }, [token, ready, open])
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
    <div {...stylex.props(styles.columns)}>
      {accounts.data.length > 0 && (
        <div>
          <button
            aria-label={hidden ? 'Show balances' : 'Hide balances'}
            onClick={() => {
              localStorage.setItem('hidden', String(!hidden))
              setHidden(!hidden)
            }}
            {...stylex.props(shared.plain)}
          >
            <Figure amount={hidden ? undefined : accounts.data.filter(shown).reduce((total, { amount }) => total + amount, 0)} />
          </button>
          {days.size > 0 && <History points={[...days].map(([day, amount]) => ({ day, amount }))} hidden={hidden} />}
        </div>
      )}
      <div {...stylex.props(styles.side)}>
        {connect.data === 409 && <p {...stylex.props(styles.notice)}>{connect.variables.bank} is already connected</p>}
        {expired.map(({ connection, institution }) => (
          <div key={connection} {...stylex.props(styles.notice)}>
            <span {...stylex.props(styles.wide)}>{institution} needs you to sign in again</span>
            <button onClick={() => started.mutate(connection)} disabled={started.isPending || fresh.isFetching} {...stylex.props(shared.label, styles.reconnect)}>
              Reconnect
            </button>
          </div>
        ))}
        <div>
          <div {...stylex.props(styles.top)}>
            <button onClick={() => setPanel({ open: true })} disabled={started.isPending || connect.isPending} {...stylex.props(shared.action, styles.wide)}>
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 4v16M4 12h16" />
              </svg>
              Add account
            </button>
            {accounts.data.length > 1 && (
              <button aria-label="Sort" aria-pressed={sorting} onClick={() => setSorting(!sorting)} {...stylex.props(styles.sort, sorting && styles.open)}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
                  <path d="M4 7h16M4 12h11M4 17h6" />
                </svg>
              </button>
            )}
          </div>
          <Fold open={sorting}>
            <div {...stylex.props(styles.across)}>
              {Object.entries(settings.sorts).map(([key, name]) => (
                <button
                  key={key}
                  aria-pressed={order.includes(key)}
                  onClick={() => {
                    const next = order.includes(key) ? order.filter((item) => item !== key) : [...order, key]
                    if (!next.length) return
                    localStorage.setItem('order', next.join())
                    setOrder(next)
                  }}
                  {...stylex.props(shared.label, styles.option, order.includes(key) && styles.on)}
                >
                  {name}
                  {order.length > 1 && order.includes(key) && <span>{order.indexOf(key) + 1}</span>}
                </button>
              ))}
              <button
                aria-pressed={banked}
                onClick={() => {
                  localStorage.setItem('banked', String(!banked))
                  setBanked(!banked)
                }}
                {...stylex.props(shared.label, styles.option, banked && styles.on)}
              >
                {settings.banked}
              </button>
            </div>
          </Fold>
        </div>
        {accounts.data.length > 0 && (
          <>
            <Breakdown
              accounts={rows}
              hidden={hidden}
              focus={kind}
              order={order}
              banked={banked}
              pick={(type) => setFocus(type === kind ? undefined : type)}
              edit={(asset) => setPanel({ open: true, asset })}
            />
            {accounts.data.some(({ connection }) => connection) && (
              <button onClick={() => fresh.refetch()} disabled={fresh.isFetching} {...stylex.props(shared.label, styles.row, shared.plain, styles.updated)}>
                Updated {ago(Math.min(...rows.flatMap(({ synced, late }) => (synced && late === undefined ? [Date.parse(synced)] : []))))}
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
                  <path d="M20 5v5h-5M4 19v-5h5M19.5 10A8 8 0 0 0 5 8.5M4.5 14A8 8 0 0 0 19 15.5" />
                </svg>
              </button>
            )}
          </>
        )}
      </div>
      <Panel
        open={panel.open}
        asset={panel.asset}
        assets={accounts.data}
        bank={() => {
          setPanel({ open: false })
          started.mutate()
        }}
        close={() => setPanel((panel) => ({ ...panel, open: false }))}
      />
    </div>
  )
}

const gutter = 'clamp(20px, 3vw, 40px)'

const styles = stylex.create({
  page: {
    boxSizing: 'border-box',
    minHeight: '100vh',
    paddingBottom: '40px',
    paddingInline: gutter,
    backgroundColor: colors.ground,
    color: colors.ink,
    fontFamily: fonts.display,
  },
  bar: {
    position: 'sticky',
    top: 0,
    zIndex: 1,
    marginInline: `calc(-1 * ${gutter})`,
    marginBottom: '31px',
    paddingTop: '31px',
    paddingBottom: '25px',
    paddingInline: gutter,
    backgroundColor: colors.ground,
  },
  wordmark: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginTop: 0,
    marginBottom: 0,
    fontWeight: 400,
    fontSize: 'clamp(22px, 2.4vw, 30px)',
    lineHeight: 1,
    letterSpacing: '-0.01em',
    textTransform: 'uppercase',
  },
  mark: {
    width: '18px',
    height: '18px',
  },
  side: {
    display: 'grid',
    gap: '24px',
    gridColumnStart: {
      default: 2,
      '@media (max-width: 900px)': 1,
    },
  },
  across: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    gap: space.button,
    marginTop: space.button,
  },
  top: {
    display: 'flex',
    gap: space.button,
  },
  wide: { flexGrow: 1 },
  sort: {
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    width: heights.button,
    height: heights.button,
    padding: 0,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.strong,
    backgroundColor: 'transparent',
    color: colors.ink,
    cursor: 'pointer',
  },
  open: {
    borderColor: colors.ink,
    backgroundColor: colors.faint,
  },
  option: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: heights.button,
    paddingInline: space.pill,
    outlineOffset: '-2px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.faint,
    backgroundColor: 'transparent',
    fontWeight: 700,
    cursor: 'pointer',
  },
  on: {
    borderColor: 'transparent',
    color: colors.ink,
    backgroundImage: chosen.fill,
    boxShadow: chosen.glow,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  notice: {
    display: 'flex',
    alignItems: 'center',
    gap: space.heading,
    boxSizing: 'border-box',
    minHeight: sizes.bar,
    marginBlock: 0,
    paddingBlock: space.button,
    paddingInlineStart: sizes.inset,
    paddingInlineEnd: space.choice,
    backgroundImage: `linear-gradient(90deg, color-mix(in srgb, ${colors.warm} 20%, transparent), color-mix(in srgb, ${colors.warm} 4%, transparent) 70%, transparent)`,
    boxShadow: `inset ${sizes.edge} 0 0 ${colors.warm}`,
    fontSize: sizes.title,
    lineHeight: 1.2,
    letterSpacing: sizes.track,
  },
  reconnect: {
    flexShrink: 0,
    height: heights.pill,
    paddingInline: space.choice,
    borderWidth: sizes.line,
    borderStyle: 'solid',
    borderColor: colors.warm,
    backgroundColor: 'transparent',
    color: colors.warm,
    fontWeight: 700,
    cursor: { default: 'pointer', ':disabled': 'default' },
    opacity: { default: 1, ':disabled': 0.5 },
  },
  updated: {
    justifySelf: 'start',
    gap: '8px',
  },
  columns: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'minmax(0, 1fr) minmax(0, 480px)',
      '@media (max-width: 900px)': 'minmax(0, 1fr)',
    },
    gap: '60px',
    alignItems: 'start',
  },
})

export default App
