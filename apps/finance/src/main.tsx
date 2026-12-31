import { createRootRoute, createRoute, createRouter, RouterProvider } from '@salad/state/router'
import { QueryClientProvider } from '@salad/state/query'
import { createRoot } from 'react-dom/client'
import { z } from 'zod'
import '@salad/ui/base.css'
import { App, Home } from './app.tsx'
import { queries } from './client'
import { spans } from './dates'
import { settings } from './settings'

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
    span: kept(z.enum(spans)),
    at: kept(z.iso.date()),
    day: kept(z.iso.date()),
    kind: kept(z.string()),
    category: kept(z.string()),
    view: kept(z.enum(settings.views)),
  }),
  component: Home,
})

const router = createRouter({ routeTree: root.addChildren([page]) })

declare module '@salad/state/router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queries}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
)
