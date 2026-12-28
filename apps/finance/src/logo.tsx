import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, branded, saved, useSave } from './client'
import { Picked, Result, Search } from './form'
import { settings } from './settings'

export function useLogo({
  id,
  name,
  site,
  image,
  label = 'Logo',
  list = 'accounts',
}: {
  id: string
  name: string
  site: string | null | undefined
  image?: string | null | undefined
  label?: string
  list?: string
}) {
  const [picking, setPicking] = useState(false)
  const save = useSave((site: string | null) => parseResponse(api.logos.$put({ json: { id, site } })), () => {}, list)
  const picked = save.isError ? undefined : save.variables
  const shown = picked === undefined ? site : picked
  const picture = (picked === undefined && image && saved(image)) || (shown && branded(shown))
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
    field: <Picked label={label} picture={picture} name={save.isError ? settings.notes.failed : (shown ?? (picture && name))} open={() => setPicking(true)} />,
  }
}
