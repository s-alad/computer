import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { cards } from './cards.json'
import { api, saved, useEdit } from './client'
import { Picked, Result, Search } from './form'

export function useCard({ id, card, face }: { id: string; card: string | null; face: string | null }) {
  const [picking, setPicking] = useState(false)
  const edit = useEdit()
  const put = (card: string | null) => () => parseResponse(api.cards[':id'].$put({ param: { id }, json: { card } }))
  const pick = (next: string) => {
    setPicking(false)
    return edit(put(next), put(card))
  }

  return {
    search: picking && (
      <Search
        title="Card"
        hint="Search cards"
        find={async (text) => cards.filter(({ bank, name }) => text.split(' ').every((word) => `${bank} ${name}`.toLowerCase().includes(word.toLowerCase())))}
        back={() => setPicking(false)}
      >
        {({ name, picture }) => <Result key={picture} picture={picture} name={name} pick={() => pick(picture)} />}
      </Search>
    ),
    field: <Picked label="Card" picture={face && saved(face)} name={cards.find(({ picture }) => picture === card)?.name} open={() => setPicking(true)} />,
  }
}
