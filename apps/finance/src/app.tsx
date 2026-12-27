import * as stylex from '@stylexjs/stylex'
import { Avatar } from '@salad/auth/avatar'
import { authClient, enter, pass } from '@salad/auth/client'
import { fonts } from '@salad/fonts/fonts.stylex'
import mark from '@salad/ui/mark.svg'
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
      <h1 {...stylex.props(styles.wordmark)}>
        <img src={mark} alt="" {...stylex.props(styles.mark)} />
        {location.hostname}
      </h1>
      <Avatar />
      {isPending ? null : session ? (
        <Worth user={session.user.id} />
      ) : (
        <>
          <p {...stylex.props(styles.label)}>Net worth</p>
          <Figure />
          <p {...stylex.props(styles.tagline)}>Everything you own and owe, in one number.</p>
          <button onClick={enter} {...stylex.props(styles.action, styles.large)}>
            Sign in with a passkey
          </button>
          <p {...stylex.props(styles.label, styles.note)}>New here? The same button makes your account.</p>
        </>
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
  const add = (size?: stylex.StyleXStyles) => (
    <button onClick={() => open()} disabled={!ready || connect.isPending} {...stylex.props(styles.action, size)}>
      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 4v16M4 12h16" />
      </svg>
      Add account
    </button>
  )

  if (!accounts.data) return null

  return (
    <div {...stylex.props(styles.columns)}>
      <div>
        <p {...stylex.props(styles.label)}>Net worth</p>
        <Figure amount={accounts.data.reduce((total, { amount }) => total + amount, 0)} />
      </div>
      {accounts.data.length ? (
        <div {...stylex.props(styles.side)}>
          {add(styles.wide)}
          <Breakdown accounts={accounts.data} />
        </div>
      ) : (
        <section>
          <h2 {...stylex.props(styles.heading)}>Add your first account</h2>
          {add(styles.large)}
          <p {...stylex.props(styles.promise)}>
            You sign in on your bank’s own page. Finance never sees your password and can only read balances.
          </p>
        </section>
      )}
    </div>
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
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginTop: 0,
    marginBottom: '56px',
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
  tagline: {
    marginTop: '36px',
    marginBottom: '30px',
    color: colors.soft,
    fontSize: '24px',
    lineHeight: 1.25,
    letterSpacing: '0.01em',
  },
  note: {
    marginTop: '16px',
    fontSize: '10px',
  },
  heading: {
    marginTop: 0,
    marginBottom: '28px',
    fontWeight: 400,
    fontSize: '34px',
    lineHeight: 1,
    letterSpacing: '-0.01em',
  },
  promise: {
    marginTop: '28px',
    marginBottom: 0,
    color: colors.quiet,
    fontSize: '16px',
    lineHeight: 1.4,
    letterSpacing: '0.01em',
  },
  side: {
    display: 'grid',
    gap: '24px',
  },
  wide: {
    justifyContent: 'center',
    height: '44px',
  },
  action: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    height: '36px',
    paddingInline: '16px',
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
  large: {
    height: '52px',
    paddingInline: '24px',
    fontSize: '12px',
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
