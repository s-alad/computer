import { log } from '@salad/log/client'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@salad/fonts/fonts.css'
import App from './app.tsx'

const report = (error: Error) => log.error({ action: 'query', message: error.message, error })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient({ queryCache: new QueryCache({ onError: report }), mutationCache: new MutationCache({ onError: report }) })}>
    <App />
  </QueryClientProvider>,
)
