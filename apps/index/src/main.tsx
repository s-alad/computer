import '@salad/log/client'
import '@salad/ui/base.css'
import { Aurora } from '@salad/ui/aurora'
import { Page } from '@salad/ui/page'
import { palette } from '@salad/ui/palettes'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(
  <Page clear>
    <Aurora palette={palette} />
  </Page>,
)
