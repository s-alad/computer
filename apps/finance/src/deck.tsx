import { Drawer } from '@salad/ui/drawer'
import { looks, text, tones } from '@salad/ui/styles'
import * as stylex from '@stylexjs/stylex'
import { useState } from 'react'
import { Card } from './card'
import { useCards, useHeld } from './credits'
import { sum } from './flows'
import { Stack } from './form'
import { Group, Mask, Money, Row, Section } from './list'
import { Fees } from './perks'
import { Top } from './top'

export function Deck({ style }: { style: stylex.StyleXStyles }) {
  const [panel, setPanel] = useState<{ open: boolean; id?: string }>({ open: false })
  const cards = useHeld() ?? []
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  return (
    cards.length > 0 && (
      <>
        <button onClick={() => setPanel({ open: true })} {...stylex.props(looks.plain, text.action, tones.quiet, looks.tab, style)}>
          Cards
          <span {...stylex.props(text.figure, tones.soft)}>
            <Money amount={sum(cards)} />
          </span>
        </button>
        <Drawer open={panel.open} close={close}>
          {panel.id ? <Card key={panel.id} id={panel.id} back={() => setPanel({ open: true })} close={close} /> : <All pick={(id) => setPanel({ open: true, id })} />}
        </Drawer>
      </>
    )
  )
}

function All({ pick }: { pick: (id: string) => void }) {
  const cards = useCards().toSorted((a, b) => a.amount - b.amount)
  const held = useHeld() ?? []
  const fee = sum(cards.map(({ terms }) => ({ amount: terms?.fee ?? 0 })))

  return (
    <>
      <Top title="Cards" amount={sum(held)} word="owed" />
      <Stack>
        {fee > 0 && <Fees back={sum(cards.map(({ back }) => ({ amount: back })))} fee={fee} word="yearly fees" />}
        {cards.length > 0 && (
          <Section name={`${cards.length} cards`}>
            <Group>
              {cards.map(({ id, image, name, face, mask, terms, amount }) => (
                <Row
                  key={id}
                  image={image}
                  name={name}
                  sub={
                    terms &&
                    (terms.fee ? (
                      <>
                        <span {...stylex.props(tones.soft)}>${terms.fee}</span> a year
                      </>
                    ) : (
                      'No fee'
                    ))
                  }
                  digits={mask && <Mask bank={face} mask={mask} />}
                  amount={amount}
                  tone={amount ? 'soft' : 'quiet'}
                  pick={() => pick(id)}
                />
              ))}
            </Group>
          </Section>
        )}
      </Stack>
    </>
  )
}
