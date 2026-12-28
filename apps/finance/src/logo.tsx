import * as stylex from '@stylexjs/stylex'
import { looks, text, tones } from '@salad/ui/styles'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, branded, useSave } from './client'
import { Field, Icon, Result, Search } from './form'
import { settings } from './settings'
import { styles } from './shared'

export function useLogo({
  id,
  name,
  site,
  logo,
  label = 'Logo',
  list = 'accounts',
}: {
  id: string
  name: string
  site: string | null | undefined
  logo?: string | null
  label?: string
  list?: string
}) {
  const [picking, setPicking] = useState(false)
  const save = useSave((site: string | null) => parseResponse(api.logos.$put({ json: { id, site } })), () => {}, list)
  const picked = save.isError ? undefined : save.variables
  const shown = picked === undefined ? site : picked
  const picture = (picked === undefined && logo) || (shown && branded(shown))
  const pick = (site: string | null) => {
    save.mutate(site)
    setPicking(false)
  }

  return {
    search: picking && (
      <Search
        title="Logo"
        hint="Search companies"
        find={(text) => parseResponse(api.logos.$get({ query: { text } }))}
        back={() => setPicking(false)}
        empty={picture && <Result name="No logo" pick={() => pick(null)} />}
      >
        {({ name, domain }) => <Result key={domain} site={domain} name={name} label={domain} pick={() => pick(domain)} />}
      </Search>
    ),
    field: (
      <Field label={label}>
        <button type="button" onClick={() => setPicking(true)} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.pick)}>
          {picture && <img src={picture} alt="" {...stylex.props(styles.tile)} />}
          <span {...stylex.props(looks.clip, styles.found)}>{save.isError ? settings.notes.failed : (shown ?? (picture && name))}</span>
          <Icon small path="M5 9l7 7 7-7" />
        </button>
      </Field>
    ),
  }
}
