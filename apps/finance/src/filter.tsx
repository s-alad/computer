import { Choice } from '@salad/ui/choice'
import { Box, Input } from '@salad/ui/field'
import { Icon } from '@salad/ui/icon'
import { text, tones } from '@salad/ui/styles'
import { useState, type ReactNode } from 'react'
import { useGo } from './route'
import { settings } from './settings'
import { Pinned, Sort, Sorting, Tools } from './view'

const views = Object.entries(settings.views).map(([label, key]) => ({ key, label }))

export type View = (typeof views)[number]['key']

export function Filter({ lead, view, find, hint, change, children }: { lead: ReactNode; view: View; find: string; hint: string; change: (find: string) => void; children: ReactNode }) {
  const go = useGo()
  const [open, setOpen] = useState(false)
  return (
    <Pinned>
      <Tools>
        {lead}
        <Sort open={open} toggle={() => setOpen(!open)} />
      </Tools>
      <Sorting open={open}>
        <Choice boxed label="Group by" options={views} value={view} change={(key) => go({ view: key === settings.views.Category ? undefined : key })} />
        <Box small>
          <Icon name="search" style={tones.quiet} />
          <Input value={find} onChange={(event) => change(event.target.value)} placeholder={hint} style={text.label} />
        </Box>
      </Sorting>
      {children}
    </Pinned>
  )
}
