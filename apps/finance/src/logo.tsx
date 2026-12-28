import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, branded, saved, useEdit } from './client'
import { Picked, Result, Search } from './form'

export function useLogo({
  id,
  name,
  site,
  image,
  label = 'Logo',
  list = 'accounts',
  adopt,
}: {
  id: string
  name: string
  site: string | null | undefined
  image?: string | null | undefined
  label?: string
  list?: string
  adopt?: ((name: string) => Promise<unknown>) | false
}) {
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<string | null>()
  const edit = useEdit(list)
  const put = (site: string | null | undefined, name = id) => () => parseResponse(api.logos.$put({ json: { id: name, site } }))
  const shown = picked === undefined ? site : picked
  const picture = (picked === undefined && image && saved(image)) || (shown && branded(shown))
  const pick = async (next: string | null, company?: string) => {
    setPicked(next)
    setPicking(false)
    if (adopt && company) await edit(() => adopt(company).then(put(next, company)), () => adopt(''))
    else await edit(put(next), put(site ?? (image ? undefined : null)))
    setPicked(undefined)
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
        {({ name, domain }) => <Result key={domain} site={domain} name={name} label={domain} pick={() => pick(domain, name)} />}
      </Search>
    ),
    field: <Picked label={label} picture={picture} name={shown ?? (picture && name)} open={() => setPicking(true)} />,
  }
}
