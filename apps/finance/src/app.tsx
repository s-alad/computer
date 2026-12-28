import * as stylex from '@stylexjs/stylex'
import { authClient } from '@salad/auth/client'
import { fonts } from '@salad/fonts/fonts.stylex'
import { log } from '@salad/log/client'
import { Outlet } from '@salad/state/router'
import { Account } from '@salad/ui/account'
import mark from '@salad/ui/mark.svg'
import { Menu } from '@salad/ui/menu'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { parseResponse } from 'hono/client'
import { useEffect, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import { api, useAccounts } from './client'
import { Veil } from './money'
import { Recurring } from './recurring'
import { route } from './route'
import { Spending } from './spending'
import { banner, colors } from './theme.stylex'
import { Worth } from './worth'

const views = { worth: Worth, spending: Spending, recurring: Recurring }

export function App() {
  const { data: session } = authClient.useSession()

  return (
    <main {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.bar)}>
        <h1 {...stylex.props(styles.wordmark)}>
          <img src={mark} alt="" {...stylex.props(styles.mark)} />
          <Menu />
        </h1>
        <Account />
      </header>
      {session && <Outlet />}
    </main>
  )
}

export function Page() {
  const { lens } = route.useParams()
  const [hidden, setHidden] = useState(localStorage.getItem('hidden') === 'true')
  const accounts = useAccounts()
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
  const View = accounts.data?.length ? views[lens] : Worth
  const toggle = () => {
    localStorage.setItem('hidden', String(!hidden))
    setHidden(!hidden)
  }

  return (
    <Veil value={{ hidden, toggle }}>
      <div {...stylex.props(styles.columns)}>
        <View
          bank={{
            start: (connection) => started.mutate(connection),
            busy: started.isPending || connect.isPending,
            clash: connect.data === 409 ? connect.variables.bank : undefined,
          }}
        />
      </div>
    </Veil>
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
    marginBottom: banner.gap,
    paddingTop: banner.top,
    paddingBottom: banner.bottom,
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
    fontSize: banner.type,
    lineHeight: 1,
    letterSpacing: '-0.01em',
    textTransform: 'uppercase',
  },
  mark: {
    width: '18px',
    height: '18px',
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
