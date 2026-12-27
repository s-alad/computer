import { url } from '@salad/auth/url'
import { initLog, log } from 'evlog/client'

initLog({ service: location.hostname, transport: { enabled: true, endpoint: `${url}/api/log`, credentials: 'include' } })

addEventListener('error', ({ message, error }) => log.error({ action: 'uncaught', message, error }))
addEventListener('unhandledrejection', ({ reason }) => log.error({ action: 'rejected', message: String(reason), error: reason }))

export { log }
