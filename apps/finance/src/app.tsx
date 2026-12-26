import * as stylex from '@stylexjs/stylex'
import { Avatar } from '@salad/auth/avatar'
import { authClient, enter, pass } from '@salad/auth/client'
import { fonts } from '@salad/fonts/fonts.stylex'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { hc } from 'hono/client'
import { usePlaidLink } from 'react-plaid-link'
import type { Api } from './api'
import { Breakdown } from './breakdown'
import { Figure } from './figure'
import { colors } from './theme.stylex'

const { api } = hc<Api>('/', { headers: async () => ({ authorization: `Bearer ${await pass()}` }) })

function App() {
  const { data: session, isPending } = authClient.useSession()

  return (
    <main {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.wordmark)}>{location.hostname}</h1>
      <Avatar />
      {isPending ? null : session ? (
        <Worth user={session.user.id} />
      ) : (
        <button onClick={enter} {...stylex.props(styles.action)}>
          Sign in with a passkey
        </button>
      )}
    </main>
  )
}

function Worth({ user }: { user: string }) {
  const queries = useQueryClient()
  const accounts = useQuery({
    queryKey: ['accounts', user],
    queryFn: async () => (await (await api.accounts.$get()).json()).map((row) => ({ ...row, amount: Number(row.amount) })),
  })
  const link = useQuery({ queryKey: ['link', user], queryFn: async () => (await api.link.$post()).json() })
  const connect = useMutation({
    mutationFn: (token: string) => api.connect.$post({ json: { token } }),
    onSuccess: () => queries.invalidateQueries(),
  })
  const { open, ready } = usePlaidLink({
    token: link.data?.token ?? null,
    onSuccess: (token) => {
      if (token) connect.mutate(token)
    },
  })
  const add = (
    <button onClick={() => open()} disabled={!ready || connect.isPending} {...stylex.props(styles.action)}>
      Add account
    </button>
  )

  if (!accounts.data) return null
  if (!accounts.data.length) return add

  return (
    <>
      <div {...stylex.props(styles.add)}>{add}</div>
      <div {...stylex.props(styles.columns)}>
        <div>
          <p {...stylex.props(styles.label)}>Net worth</p>
          <Figure amount={accounts.data.reduce((total, { amount }) => total + amount, 0)} />
        </div>
        <Breakdown accounts={accounts.data} />
      </div>
    </>
  )
}

const styles = stylex.create({
  page: {
    boxSizing: 'border-box',
    minHeight: '100vh',
    paddingTop: '28px',
    paddingBottom: '40px',
    paddingInline: 'clamp(20px, 3vw, 40px)',
    backgroundColor: colors.ground,
    color: colors.ink,
    fontFamily: fonts.display,
  },
  wordmark: {
    marginTop: 0,
    marginBottom: '56px',
    fontWeight: 400,
    fontSize: 'clamp(22px, 2.4vw, 30px)',
    lineHeight: 1,
    letterSpacing: '-0.01em',
    textTransform: 'uppercase',
  },
  add: {
    position: 'absolute',
    top: '28px',
    right: 'calc(48px + clamp(26px, 3vw, 40px))',
  },
  action: {
    height: '40px',
    paddingInline: '18px',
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
