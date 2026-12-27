import * as stylex from '@stylexjs/stylex'
import { Avatar } from '@salad/auth/avatar'
import { authClient, pass } from '@salad/auth/client'
import { fonts } from '@salad/fonts/fonts.stylex'
import mark from '@salad/ui/mark.svg'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { hc } from 'hono/client'
import { useEffect, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import type { Api } from './api'
import { Breakdown } from './breakdown'
import { Figure } from './figure'
import { History } from './history'
import { colors } from './theme.stylex'

const { api } = hc<Api>('/', { headers: async () => ({ authorization: `Bearer ${await pass()}` }) })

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
  const queries = useQueryClient()
  const [hidden, setHidden] = useState(false)
  const fresh = useQuery({ queryKey: ['fresh', user], queryFn: async () => (await api.refresh.$post()).status })
  const accounts = useQuery({
    queryKey: ['accounts', user, fresh.dataUpdatedAt],
    queryFn: async () => (await (await api.accounts.$get()).json()).map((row) => ({ ...row, amount: Number(row.amount) })),
    placeholderData: keepPreviousData,
  })
  const history = useQuery({
    queryKey: ['history', user, accounts.dataUpdatedAt],
    queryFn: async () => (await (await api.history.$get()).json()).map((row) => ({ ...row, amount: Number(row.amount) })),
    enabled: accounts.isSuccess,
    placeholderData: keepPreviousData,
  })
  const returned = location.search.includes('oauth_state_id')
  const link = useQuery({
    queryKey: ['link', user],
    queryFn: async () => {
      const saved = location.search.includes('oauth_state_id') && localStorage.getItem('link')
      if (saved) return { token: saved }
      const fresh = await (await api.link.$post()).json()
      localStorage.setItem('link', fresh.token)
      return fresh
    },
  })
  const connect = useMutation({
    mutationFn: (token: string) => api.connect.$post({ json: { token } }),
    onSuccess: () => {
      window.history.replaceState(null, '', location.pathname)
      return queries.invalidateQueries()
    },
  })
  const { open, ready } = usePlaidLink({
    token: link.data?.token ?? null,
    ...(returned && { receivedRedirectUri: location.href }),
    onSuccess: (token) => {
      if (token) connect.mutate(token)
    },
  })
  useEffect(() => {
    if (returned && ready) open()
  }, [returned, ready, open])
  if (!accounts.data || !history.data) return null

  return (
    <div {...stylex.props(styles.columns)}>
      {accounts.data.length > 0 && (
        <div>
          <div {...stylex.props(styles.row, styles.figure)}>
            <Figure amount={hidden ? undefined : accounts.data.reduce((total, { amount }) => total + amount, 0)} />
            <button aria-label={hidden ? 'Show balances' : 'Hide balances'} onClick={() => setHidden(!hidden)} {...stylex.props(styles.plain)}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
                <path d="M2 12c2.5-4.5 6-7 10-7s7.5 2.5 10 7c-2.5 4.5-6 7-10 7s-7.5-2.5-10-7z" />
                {hidden ? <path d="M4 20L20 4" /> : <circle cx="12" cy="12" r="3" />}
              </svg>
            </button>
          </div>
          <History points={history.data} hidden={hidden} />
        </div>
      )}
      <div {...stylex.props(styles.side)}>
        <button onClick={() => open()} disabled={!ready || connect.isPending} {...stylex.props(styles.action)}>
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 4v16M4 12h16" />
          </svg>
          Add account
        </button>
        {accounts.data.length > 0 && (
          <>
            <Breakdown accounts={accounts.data} hidden={hidden} />
            <button onClick={() => fresh.refetch()} disabled={fresh.isFetching} {...stylex.props(styles.label, styles.row, styles.plain, styles.updated)}>
              Updated {ago(Math.min(...accounts.data.flatMap(({ synced }) => (synced ? [Date.parse(synced)] : []))))}
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
                <path d="M20 5v5h-5M4 19v-5h5M19.5 10A8 8 0 0 0 5 8.5M4.5 14A8 8 0 0 0 19 15.5" />
              </svg>
            </button>
          </>
        )}
      </div>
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
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  plain: {
    display: 'inline-flex',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: colors.quiet,
    cursor: 'pointer',
  },
  figure: {
    alignItems: 'baseline',
    gap: '20px',
  },
  updated: {
    justifySelf: 'start',
    marginBottom: 0,
    gap: '8px',
  },
  action: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    height: '44px',
    borderWidth: 0,
    backgroundColor: colors.accent,
    color: colors.ground,
    fontFamily: fonts.mono,
    fontSize: '11px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
    cursor: { default: 'pointer', ':disabled': 'default' },
    opacity: { default: 1, ':disabled': 0.5 },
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
  label: {
    marginTop: 0,
    marginBottom: '12px',
    color: colors.quiet,
    fontFamily: fonts.mono,
    fontSize: '11px',
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
  },
})

export default App
