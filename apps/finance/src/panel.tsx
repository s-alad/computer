import * as stylex from '@stylexjs/stylex'
import { Drawer } from '@salad/ui/drawer'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, useSave } from './client'
import { Coins, Crypto, Held } from './coins'
import { Choice, Field, Form, Heading, Options, Remove, Save, Total, Value } from './form'
import { settings } from './settings'
import { shared, styles } from './shared'

const kinds = Object.entries(settings.kinds)
  .map(([key, { label }]) => ({ key, label }))
  .filter(({ label }, index, all) => all.findIndex((other) => other.label === label) === index)

export type Asset = {
  id: string
  connection: string | null
  address: string | null
  name: string
  ticker: string | null
  held: string | null
  amount: number
}

export function Panel({
  open,
  asset,
  assets,
  bank,
  close,
}: {
  open: boolean
  asset: Asset | undefined
  assets: Asset[]
  bank: () => void
  close: () => void
}) {
  return (
    <Drawer open={open} close={close} style={styles.panel}>
      {!asset && <Add bank={bank} close={close} />}
      {asset?.address && <Wallet asset={asset} coins={assets.filter(({ connection }) => connection === asset.connection)} close={close} />}
      {asset && !asset.address && (asset.connection ? <Bank asset={asset} close={close} /> : <Edit asset={asset} close={close} />)}
    </Drawer>
  )
}

function Add({ bank, close }: { bank: () => void; close: () => void }) {
  const [step, setStep] = useState<'crypto' | 'manual'>()
  const back = () => setStep(undefined)
  if (step === 'crypto') return <Crypto back={back} close={close} />
  if (step === 'manual') return <Manual back={back} close={close} />

  return (
    <>
      <Heading title="Add account" />
      <Choice name="Bank or brokerage" hint="Plaid" pick={bank} />
      <Choice name="Crypto" hint="Wallet or amount" pick={() => setStep('crypto')} />
      <Choice name="Manual" hint="Cash, anything else" pick={() => setStep('manual')} />
    </>
  )
}

function Manual({ back, close }: { back: () => void; close: () => void }) {
  const [name, setName] = useState('')
  const [type, setType] = useState(kinds[0]!.key)
  const [amount, setAmount] = useState<number | null>(null)
  const add = useSave(() => parseResponse(api.assets.$post({ json: { name, type, amount } })), close)

  return (
    <Form title="Manual" back={back} save={() => add.mutate()}>
      <Field label="Name">
        <input required pattern=".*\S.*" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} {...stylex.props(styles.input, styles.words)} />
      </Field>
      <fieldset {...stylex.props(styles.field)}>
        <legend {...stylex.props(shared.label, styles.legend)}>Kind</legend>
        <Options name="kind" options={kinds} value={type} change={setType} />
      </fieldset>
      <Value amount={amount} change={setAmount} />
      <Save label="Add" pending={add.isPending} note={add.isError && settings.notes.failed} />
    </Form>
  )
}

function Edit({ asset, close }: { asset: Asset; close: () => void }) {
  const held = asset.held === null ? undefined : Number(asset.held)
  const [amount, setAmount] = useState<number | null>(held ?? Math.abs(asset.amount))
  const param = { id: asset.id }
  const save = useSave(() => parseResponse(api.assets[':id'].$put({ param, json: { amount } })), close)
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param })), close)

  return (
    <Form title={asset.name} save={() => save.mutate()}>
      {held === undefined ? (
        <Value amount={amount} change={setAmount} />
      ) : (
        <>
          <Held ticker={asset.ticker} amount={amount} change={setAmount} />
          {held > 0 && <Total amount={((amount ?? 0) * asset.amount) / held} />}
        </>
      )}
      <div {...stylex.props(styles.actions)}>
        <Save label="Save" pending={save.isPending || remove.isPending} note={(save.isError || remove.isError) && settings.notes.failed} />
        <Remove remove={remove} />
      </div>
    </Form>
  )
}

function Bank({ asset, close }: { asset: Asset; close: () => void }) {
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param: { id: asset.id } })), close)

  return (
    <>
      <Heading title={asset.name} />
      <div {...stylex.props(styles.fields)}>
        <Total amount={asset.amount} />
        <Remove remove={remove} />
      </div>
    </>
  )
}

function Wallet({ asset, coins, close }: { asset: Asset; coins: Asset[]; close: () => void }) {
  const remove = useSave(() => parseResponse(api.wallets[':id'].$delete({ param: { id: asset.connection! } })), close)

  return (
    <>
      <Heading title="Wallet" />
      <div {...stylex.props(styles.fields)}>
        <Field label="Public address">
          <input readOnly value={asset.address ?? ''} {...stylex.props(styles.input, styles.figures, styles.address)} />
        </Field>
        <Coins coins={coins} />
        <Total amount={coins.reduce((total, { amount }) => total + amount, 0)} />
        <Remove remove={remove} />
      </div>
    </>
  )
}
