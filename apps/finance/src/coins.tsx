import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Field, Input, Note } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { text, tones } from '@salad/ui/styles'
import { letters, screens } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useQuery } from '@salad/state/query'
import { parseResponse, type InferResponseType } from 'hono/client'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { api, useSave } from './client'
import { sum } from './flows'
import { Count, Form, Picked, Result, Search, Total, type Counted } from './form'
import { Group, Row, Section } from './list'
import { fraction, quantity } from './money'
import type { Asset } from './panel'
import { settings } from './settings'

const { notes, okx } = settings

const ways = [
  { key: 'wallet', label: 'Wallet address' },
  { key: 'coin', label: 'Coin and amount' },
]

type Found = InferResponseType<typeof api.coins.$get, 200>[number]
type Step = { back: () => void; close: () => void; children: ReactNode }

export function Crypto({ back, close }: { back: () => void; close: () => void }) {
  const [way, setWay] = useState(ways[0]!.key)
  const Step = way === 'wallet' ? Wallet : Coin

  return (
    <Step back={back} close={close}>
      <Choice label="Way" options={ways} value={way} change={setWay} />
    </Step>
  )
}

function Wallet({ back, close, children }: Step) {
  const [address, setAddress] = useState('')
  const valid = new RegExp(`^(${okx.address})$`).test(address)
  const found = useQuery({
    queryKey: ['wallet', address],
    queryFn: () => parseResponse(api.wallets.look.$post({ json: { address } })),
    enabled: valid,
    retry: false,
  })
  const add = useSave(() => parseResponse(api.wallets.$post({ json: { address } })), close)
  const note = () => {
    if (address && !valid) return notes.address
    if (found.isFetching) return notes.looking
    return found.isError ? notes.lookup : found.data?.length === 0 && notes.empty
  }

  return (
    <Form title="Crypto" back={back} save={() => add.mutate()}>
      {children}
      <Address
        required
        pattern={okx.address}
        value={address}
        onChange={(event) => setAddress(event.target.value.trim())}
      />
      {found.data && found.data.length > 0 && (
        <Coins coins={found.data.map((coin) => ({ ...coin, id: coin.coin }))} />
      )}
      <Note>{note()}</Note>
      <Button type="submit" disabled={add.isPending || !found.data?.length}>
        Add
      </Button>
    </Form>
  )
}

function Coin({ back, close, children }: Step) {
  const [picking, setPicking] = useState(false)
  const [coin, setCoin] = useState<Found>()
  const [amount, setAmount] = useState<number | null>(null)
  const add = useSave(() => parseResponse(api.coins.$post({ json: { coin: coin?.coin ?? '', amount } })), close)
  if (picking) {
    return (
      <Search title="Coin" hint="Search coins" find={(text) => parseResponse(api.coins.$get({ query: { text } }))} back={() => setPicking(false)}>
        {(coin) => (
          <Result
            key={coin.coin}
            name={coin.name}
            label={coin.ticker}
            pick={() => {
              setCoin(coin)
              setPicking(false)
            }}
          />
        )}
      </Search>
    )
  }

  return (
    <Form title="Crypto" back={back} save={() => add.mutate()}>
      {children}
      <Picked label="Coin" name={coin?.name} open={() => setPicking(true)} />
      <Held ticker={coin?.ticker} amount={amount} change={setAmount} />
      {coin && <Total amount={(amount ?? 0) * coin.price} />}
      <Button type="submit" disabled={add.isPending || !coin}>
        Add
      </Button>
    </Form>
  )
}

export const Address = (props: Omit<ComponentProps<typeof Input>, 'style'>) => (
  <Field label="Public address">
    <Input spellCheck={false} {...props} style={[text.figure, styles.address]} />
  </Field>
)

export const Held = ({ ticker, ...props }: Counted & { ticker: string | null | undefined }) => (
  <Field label="Amount">
    <Count format={fraction} {...props} />
    <span {...stylex.props(text.label, tones.quiet)}>{ticker}</span>
  </Field>
)

export const Cents = (props: Counted) => (
  <Field label="Cents per point">
    <Count format={fraction} {...props} />
  </Field>
)

export const Coins = ({ coins }: { coins: Pick<Asset, 'id' | 'name' | 'ticker' | 'held' | 'network' | 'amount'>[] }) => (
  <Section name="Coins" amount={sum(coins)}>
    <Group>
      {coins
        .toSorted((a, b) => b.amount - a.amount)
        .map(({ id, name, ticker, held, network, amount }) => (
          <Row key={id} bare name={name} sub={`${quantity.format(Number(held))} ${ticker}`} digits={network && <Pill>{network}</Pill>} amount={amount} />
        ))}
    </Group>
  </Section>
)

const styles = stylex.create({
  address: { fontSize: { default: letters.figure, [screens.phone]: letters.label } },
})
