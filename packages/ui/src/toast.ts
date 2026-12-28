import { Toast } from '@base-ui/react/toast'
import { settings } from './settings'

export const toasts = Toast.createToastManager()

export const toast = (title = settings.failed) => toasts.add({ id: title, title, priority: 'high' })
