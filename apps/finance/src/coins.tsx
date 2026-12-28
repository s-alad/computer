import * as stylex from '@stylexjs/stylex'
import { NumberInput } from '@salad/ui/number'
import { looks, text, tones } from '@salad/ui/styles'
import { useQuery } from '@tanstack/react-query'
import { DetailedError, parseResponse, type InferResponseType } from 'hono/client'
import { useState, type ReactNode } from 'react'
import { api, useSave } from './client'
import { Field, Form, Icon, Options, Result, Save, Search, Total } from './form'
import { fraction, money, quantity } from './money'
import { settings } from './settings'
import { styles } from './shared'

const { notes, okx } = settings

const ways = [
  { key: 'wallet', label: 'Wallet address' },
  { key: 'coin', label: 'Coin and amount' },
]

type Found = InferResponseType<typeof api.coins.$get, 200>[number]
type Step = { back: () => void; close: () => void; children: ReactNode }

export function Crypto({ back, close }: { back: () => void; close: () => void }) {
  const [way, setWay] = useState('wallet')
  const Step = way === 'wallet' ? Wallet : Coin

  return (
    <Step back={back} close={close}>
      <Options name="way" options={ways} value={way} change={setWay} />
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
    if (add.isError) return add.error instanceof DetailedError && add.error.statusCode === 409 ? notes.twice : notes.failed
    if (address && !valid) return notes.address
    if (found.isFetching) return notes.looking
    return found.isError ? notes.lookup : found.data?.length === 0 && notes.empty
  }

  return (
    <Form title="Crypto" back={back} save={() => add.mutate()}>
      {children}
      <Field label="Public address">
        <input
          required
          pattern={okx.address}
          autoComplete="off"
          spellCheck={false}
          value={address}
          onChange={(event) => {
            add.reset()
            setAddress(event.target.value.trim())
          }}
          {...stylex.props(text.figure, tones.ink, styles.input, styles.address)}
        />
      </Field>
      {found.data && found.data.length > 0 && (
        <>
          <Coins coins={found.data.map((coin) => ({ ...coin, id: coin.coin }))} />
          <Total amount={found.data.reduce((total, { amount }) => total + amount, 0)} />
        </>
      )}
      <Save label="Add" pending={add.isPending || !found.data?.length} note={note()} />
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
      <Field label="Coin">
        <button type="button" onClick={() => setPicking(true)} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.pick)}>
          {coin?.name}
          <Icon small path="M5 9l7 7 7-7" />
        </button>
      </Field>
      <Held ticker={coin?.ticker} amount={amount} change={setAmount} />
      {coin && <Total amount={(amount ?? 0) * coin.price} />}
      <Save label="Add" pending={add.isPending || !coin} note={add.isError && notes.failed} />
    </Form>
  )
}

export const Held = ({
  ticker,
  amount,
  change,
}: {
  ticker: string | null | undefined
  amount: number | null
  change: (amount: number | null) => void
}) => (
  <Field label="Amount">
    <NumberInput required min={0} step="any" format={fraction} value={amount} onValueChange={change} style={[text.figure, tones.ink, styles.input]} />
    <span {...stylex.props(text.label, tones.quiet)}>{ticker}</span>
  </Field>
)

export const Coins = ({ coins }: { coins: { id: string; name: string; ticker: string | null; held: string | null; amount: number }[] }) => (
  <div>
    {coins
      .toSorted((a, b) => b.amount - a.amount)
      .map(({ id, name, ticker, held, amount }) => (
        <div key={id} {...stylex.props(styles.coin)}>
          <span {...stylex.props(styles.lines)}>
            <span {...stylex.props(text.name, looks.clip)}>{name}</span>
            <span {...stylex.props(text.label, tones.quiet, looks.clip)}>
              {quantity.format(Number(held))} {ticker}
            </span>
          </span>
          <span {...stylex.props(text.figure, tones.soft)}>{money(amount)}</span>
        </div>
      ))}
  </div>
)
