import { Button } from '@salad/ui/button'
import { Foot } from '@salad/ui/drawer'
import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import { space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { cards as pictures } from './cards.json'
import { api, saved, useEdit, useSave } from './client'
import { useCards, type Card as Held } from './credits'
import { full, short } from './dates'
import { bunch, sentence } from './flows'
import { useFold } from './fold'
import { Picked, Result, Search, Stack } from './form'
import { Group, Mask, Pending, Row, Section, Sections } from './list'
import { useLogo } from './logo'
import { Perks, Uses } from './perks'
import { Owed, Top } from './top'

export function Card({ id, back, close }: { id: string; back?: () => void; close: () => void }) {
  const card = useCards().find((card) => card.id === id)
  return card && <Shown card={card} back={back} close={close} />
}

function Shown({ card, back, close }: { card: Held; back: (() => void) | undefined; close: () => void }) {
  const [picking, setPicking] = useState(false)
  const fold = useFold()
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
      <Top title={card.name} sub={card.institution} logo={logo} amount={card.amount} word="owed" back={back}>
        <div {...stylex.props(styles.pills)}>
          {card.mask && <Mask bank={card.face} mask={card.mask} />}
          {card.due && <Pill>Fee due {short(card.due)}</Pill>}
        </div>
        <Owed id={card.id} />
      </Top>
      <Stack>
        <Perks card={card} />
        <Uses card={card} />
        <Sections>
          {bunch(card.spent, ({ day }) => day.slice(0, 7))
            .toSorted((a, b) => b.key.localeCompare(a.key))
            .map(({ key, rows, amount }, index) => (
              <Section key={key} name={full(`${key}-01`)} amount={amount} {...fold(key, !index)}>
                <Group>
                  {rows.map((row) => (
                    <Row
                      key={row.id}
                      image={row.image}
                      name={row.name}
                      sub={<span {...stylex.props(tones.soft)}>{short(row.day)}</span>}
                      digits={row.pending ? <Pending /> : <Pill>{sentence(row.category)}</Pill>}
                      amount={row.amount}
                      tone={row.pending ? 'quiet' : 'soft'}
                    />
                  ))}
                </Group>
              </Section>
            ))}
        </Sections>
        <Picked label="Card" picture={card.face && saved(card.face)} name={pictures.find(({ picture }) => picture === card.card)?.name} open={() => setPicking(true)} />
      </Stack>
      <Foot>
        <Button look="warm" disabled={remove.isPending} onClick={() => remove.mutate()} style={styles.remove}>
          Remove
        </Button>
      </Foot>
    </>
  )
}

const styles = stylex.create({
  pills: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.small,
  },
  remove: {
    justifySelf: 'start',
    paddingInline: 0,
  },
})
