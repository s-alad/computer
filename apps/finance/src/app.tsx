import * as stylex from '@stylexjs/stylex'
import { authClient } from '@salad/auth/client'
import { log } from '@salad/log/client'
import { Outlet } from '@salad/state/router'
import { Page } from '@salad/ui/page'
import { toast } from '@salad/ui/toast'
import { page, screens, space } from '@salad/ui/tokens.stylex'
import { useMutation } from '@salad/state/query'
import { parseResponse } from 'hono/client'
import { useEffect, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import { api, queries, useAccounts } from './client'
import { Veil } from './money'
import { Recurring } from './recurring'
import { route } from './route'
import { Spending } from './spending'
import { Worth } from './worth'

const views = { worth: Worth, spending: Spending, recurring: Recurring }

export function App() {
  const { data: session } = authClient.useSession()
  useEffect(() => {
    if (!session) queries.clear()
  }, [session])

  return <Page>{session && <Outlet />}</Page>
}

export function Home() {
  const { lens } = route.useParams()
  const [hidden, setHidden] = useState(localStorage.getItem('hidden') === 'true')
  const accounts = useAccounts()
  const started = useMutation({
    mutationFn: async (connection?: string) => {
      const { token } = await parseResponse(api.link.$post({ json: { connection } }))
      localStorage.setItem('link', token)
      localStorage.setItem('repair', connection ?? '')
      return token
    },
    onError: () => toast(),
  })
  const reload = () => {
    window.history.replaceState(null, '', location.pathname)
    return queries.invalidateQueries()
  }
  const connect = useMutation({
    mutationFn: async (json: Parameters<typeof api.connect.$post>[0]['json']) => {
      const { status } = await api.connect.$post({ json })
      if (status >= 500) throw new Error(`connect ${status}`)
      return status
    },
    onError: () => toast(),
    onSettled: reload,
  })
  const returned = !started.data && location.search.includes('oauth_state_id')
  const token = started.data ?? (returned ? localStorage.getItem('link') : null)
  const { open, ready } = usePlaidLink({
    token,
    ...(returned && { receivedRedirectUri: location.href }),
    onSuccess: (token, { institution, accounts }) => {
      if (localStorage.getItem('repair')) return void reload()
      if (token) connect.mutate({ token, bank: institution?.name ?? '', masks: accounts.flatMap(({ mask }) => mask ?? []) })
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

const styles = stylex.create({
  columns: {
    display: 'grid',
    gridTemplateColumns: {
      default: `minmax(0, 1fr) minmax(0, ${page.column})`,
      [screens.narrow]: 'minmax(0, 1fr)',
    },
    gap: space.vast,
    alignItems: 'start',
  },
})
