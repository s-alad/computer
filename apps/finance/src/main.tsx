import { log } from '@salad/log/client'
import { createRootRoute, createRoute, createRouter, RouterProvider } from '@salad/state/router'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { z } from 'zod'
import './index.css'
import '@salad/fonts/fonts.css'
import { App, Page } from './app.tsx'
import { spans } from './dates'
import { settings } from './settings'

const report = (error: Error) => log.error({ action: 'query', message: error.message, error })

const kept = <Schema extends z.ZodType>(schema: Schema) => schema.optional().catch(undefined)

const root = createRootRoute({ component: App })

const page = createRoute({
  getParentRoute: () => root,
  path: '/{-$lens}',
  params: {
    parse: ({ lens }) => ({ lens: z.enum(settings.lenses).catch(settings.lenses.Worth).parse(lens) }),
    stringify: ({ lens }) => ({ lens: lens === settings.lenses.Worth ? undefined : lens }),
  },
  validateSearch: z.object({
    span: kept(z.enum(spans.map(([, span]) => span))),
    at: kept(z.iso.date()),
    day: kept(z.iso.date()),
    kind: kept(z.string()),
    category: kept(z.string()),
    group: kept(z.array(z.enum(settings.groups))),
    details: kept(z.boolean()),
  }),
  component: Page,
})

const router = createRouter({ routeTree: root.addChildren([page]) })

declare module '@salad/state/router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient({ queryCache: new QueryCache({ onError: report }), mutationCache: new MutationCache({ onError: report }) })}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
)
