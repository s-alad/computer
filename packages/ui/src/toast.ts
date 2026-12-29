import { Toast } from '@base-ui/react/toast'
import { settings } from './settings'

export const toasts = Toast.createToastManager()

const id = 'save'

export const toast = (title = settings.failed) => toasts.add({ id, title, type: 'failed', priority: 'high', actionProps: {} })

export const saved = (undo: () => void, title = settings.saved) =>
  toasts.add({
    id,
    title,
    type: 'saved',
    priority: 'low',
    actionProps: {
      children: settings.undo,
      onClick: () => {
        toasts.close(id)
        undo()
      },
    },
  })
