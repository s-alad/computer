import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import * as stylex from '@stylexjs/stylex'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { cards as pictures } from './cards.json'
import { api, saved, useEdit, useSave } from './client'
import { useCards, type Card as Held } from './credits'
import { short } from './dates'
import { sentence } from './flows'
import { Picked, Remove, Result, Search, Stack } from './form'
import { Mask, Pending, Row } from './list'
import { useLogo } from './logo'
import { Balance, Months } from './past'
import { Perks, Uses } from './perks'
import { Top } from './top'

export function Card({ id, back, close }: { id: string; back?: () => void; close: () => void }) {
  const card = useCards().find((card) => card.id === id)
  return card && <Shown card={card} back={back} close={close} />
}

function Shown({ card, back, close }: { card: Held; back: (() => void) | undefined; close: () => void }) {
  const [picking, setPicking] = useState(false)
  const edit = useEdit()
  const logo = useLogo({ ...card, id: card.bundle })
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param: { id: card.id } })), close)
  const put = (picture: string | null) => () => parseResponse(api.cards[':id'].$put({ param: { id: card.id }, json: { card: picture } }))
  if (logo.search) return logo.search
  if (picking)
    return (
      <Search
        title="Card"
        hint="Find a card"
        find={async (text) => pictures.filter(({ bank, name }) => text.split(' ').every((word) => `${bank} ${name}`.toLowerCase().includes(word.toLowerCase())))}
        back={() => setPicking(false)}
      >
        {({ name, picture }) => (
          <Result
            key={picture}
            picture={picture}
            name={name}
            pick={() => {
              setPicking(false)
              void edit(put(picture), put(card.card))
            }}
          />
        )}
      </Search>
    )

  return (
    <>
      <Top
        title={card.name}
        sub={card.institution}
        logo={logo}
        amount={card.amount}
        word="owed"
        pills={
          <>
            {card.mask && <Mask bank={card.face} mask={card.mask} />}
            {card.due && <Pill>Fee due {short(card.due)}</Pill>}
          </>
        }
        back={back}
      >
        <Balance id={card.id} />
      </Top>
      <Stack>
        <Perks card={card} />
        <Uses card={card} />
        <Months rows={card.spent}>
          {(row) => (
            <Row
              key={row.id}
              image={row.image}
              name={row.name}
              sub={<span {...stylex.props(tones.soft)}>{short(row.day)}</span>}
              digits={row.pending ? <Pending /> : <Pill>{sentence(row.category)}</Pill>}
              amount={row.amount}
              tone={row.pending ? 'quiet' : 'soft'}
            />
          )}
        </Months>
        <Picked label="Card" picture={card.face && saved(card.face)} name={pictures.find(({ picture }) => picture === card.card)?.name} open={() => setPicking(true)} />
      </Stack>
      <Remove pick={() => remove.mutate()} busy={remove.isPending} />
    </>
  )
}
