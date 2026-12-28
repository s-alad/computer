import * as stylex from '@stylexjs/stylex'
import { Drawer } from '@salad/ui/drawer'
import { looks, text, tones } from '@salad/ui/styles'
import { useMutation } from '@tanstack/react-query'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, branded, useSave } from './client'
import { Coins, Crypto, Held } from './coins'
import { Choice, Field, Form, Heading, Icon, Options, Remove, Result, Save, Search, Total, Value } from './form'
import { settings } from './settings'
import { styles } from './shared'

const { notes } = settings

const kinds = Object.entries(settings.kinds)
  .map(([key, { label }]) => ({ key, label }))
  .filter(({ label }, index, all) => all.findIndex((other) => other.label === label) === index)

export type Asset = {
  id: string
  connection: string | null
  address: string | null
  name: string
  type: string
  context: string
  site: string | null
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
      {!asset && <Add assets={assets} bank={bank} close={close} />}
      {asset?.address && <Wallet asset={asset} coins={assets.filter(({ connection }) => connection === asset.connection)} close={close} />}
      {asset && !asset.address && (asset.connection ? <Bank asset={asset} close={close} /> : <Edit asset={asset} close={close} />)}
    </Drawer>
  )
}

function Add({ assets, bank, close }: { assets: Asset[]; bank: () => void; close: () => void }) {
  const [step, setStep] = useState<'crypto' | 'manual'>()
  const back = () => setStep(undefined)
  if (step === 'crypto') return <Crypto back={back} close={close} />
  if (step === 'manual') return <Manual assets={assets} back={back} close={close} />

  return (
    <>
      <Heading title="Add account" />
      <Choice name="Bank or brokerage" hint="Plaid" pick={bank} />
      <Choice name="Crypto" hint="Wallet or amount" pick={() => setStep('crypto')} />
      <Choice name="Manual" hint="Cash, anything else" pick={() => setStep('manual')} />
    </>
  )
}

function Manual({ assets, back, close }: { assets: Asset[]; back: () => void; close: () => void }) {
  const [name, setName] = useState('')
  const [type, setType] = useState(kinds[0]!.key)
  const [own, setOwn] = useState('')
  const [context, setContext] = useState('')
  const [site, setSite] = useState<string | null>(null)
  const [amount, setAmount] = useState<number | null>(null)
  const add = useSave(() => parseResponse(api.assets.$post({ json: { name, type: own.trim() || type, context, site, amount } })), close)
  const added = [...new Set(assets.map(({ type }) => type))].filter((type) => !settings.kinds[type]).toSorted().map((type) => ({ key: type, label: type }))

  return (
    <Form title="Manual" back={back} save={() => add.mutate()}>
      <Name value={name} change={setName} />
      <fieldset {...stylex.props(styles.field)}>
        <legend {...stylex.props(text.label, tones.quiet, styles.legend)}>Kind</legend>
        <Options
          name="kind"
          options={[...kinds, ...added]}
          value={own ? '' : type}
          change={(type) => {
            setOwn('')
            setType(type)
          }}
        >
          <input
            aria-label="New kind"
            placeholder="+"
            maxLength={settings.name.long}
            autoComplete="off"
            value={own}
            onChange={(event) => setOwn(event.target.value)}
            {...stylex.props(text.action, tones.quiet, styles.option, styles.own, own !== '' && looks.chosen)}
          />
        </Options>
      </fieldset>
      <Context value={context} change={setContext} />
      <Price name={name} context={context} amount={amount} change={setAmount} brand={setSite} />
      <Save label="Add" pending={add.isPending} note={add.isError && notes.failed} />
    </Form>
  )
}

const Name = ({ value, change }: { value: string; change: (value: string) => void }) => (
  <Field label="Name">
    <input required pattern=".*\S.*" autoComplete="off" value={value} onChange={(event) => change(event.target.value)} {...stylex.props(text.name, tones.ink, styles.input)} />
  </Field>
)

const Context = ({ value, change }: { value: string; change: (value: string) => void }) => (
  <Field label="Context" tall>
    <textarea value={value} onChange={(event) => change(event.target.value)} {...stylex.props(text.name, tones.ink, styles.input, styles.context)} />
  </Field>
)

function Price({
  name,
  context,
  amount,
  change,
  brand,
}: {
  name: string
  context: string
  amount: number | null
  change: (amount: number | null) => void
  brand: (site: string | null) => void
}) {
  const look = useMutation({
    mutationFn: (json: { name: string; context: string }) => parseResponse(api.lookup.$post({ json })),
    onSuccess: ({ value, site }) => {
      if (!value) return
      change(value)
      brand(site)
    },
  })
  const current = look.variables?.name === name && look.variables.context === context
  const found = current ? look.data : undefined
  const note = current && look.isError ? notes.lookup : found && (found.value ? found.rough && notes.rough : notes.unsure)

  return (
    <>
      <Value amount={amount} change={change}>
        <button type="button" disabled={look.isPending || !name.trim()} onClick={() => look.mutate({ name, context })} {...stylex.props(text.action, looks.plain, styles.look)}>
          {look.isPending ? notes.looking : found?.value ? 'Look again' : 'Look up'}
        </button>
      </Value>
      {note && (
        <p role="alert" {...stylex.props(text.label, tones.warm, styles.note)}>
          {note}
        </p>
      )}
    </>
  )
}

function Edit({ asset, close }: { asset: Asset; close: () => void }) {
  const held = asset.held === null ? undefined : Number(asset.held)
  const [amount, setAmount] = useState<number | null>(held ?? Math.abs(asset.amount))
  const [name, setName] = useState(asset.name)
  const [context, setContext] = useState(asset.context)
  const [site, setSite] = useState(asset.site)
  const [picking, setPicking] = useState(false)
  const param = { id: asset.id }
  const save = useSave(() => parseResponse(api.assets[':id'].$put({ param, json: { name, context, site, amount } })), close)
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param })), close)
  const pick = (site: string | null) => {
    setSite(site)
    setPicking(false)
  }
  if (picking) {
    return (
      <Search
        title="Logo"
        hint="Search companies"
        find={(text) => parseResponse(api.logos.$get({ query: { text } }))}
        back={() => setPicking(false)}
        empty={site && <Result name="No logo" pick={() => pick(null)} />}
      >
        {({ name, domain }) => <Result key={domain} site={domain} name={name} label={domain} pick={() => pick(domain)} />}
      </Search>
    )
  }

  return (
    <Form title={asset.name} save={() => save.mutate()}>
      {held === undefined ? (
        <>
          <Name value={name} change={setName} />
          <Field label="Logo">
            <button type="button" onClick={() => setPicking(true)} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.pick)}>
              {site && <img src={branded(site)} alt="" {...stylex.props(styles.tile)} />}
              <span {...stylex.props(looks.clip, styles.found)}>{site}</span>
              <Icon small path="M5 9l7 7 7-7" />
            </button>
          </Field>
          <Context value={context} change={setContext} />
          <Price name={name} context={context} amount={amount} change={setAmount} brand={(found) => setSite((old) => old ?? found)} />
        </>
      ) : (
        <>
          <Held ticker={asset.ticker} amount={amount} change={setAmount} />
          {held > 0 && <Total amount={((amount ?? 0) * asset.amount) / held} />}
        </>
      )}
      <div {...stylex.props(styles.actions)}>
        <Save label="Save" pending={save.isPending || remove.isPending} note={(save.isError || remove.isError) && notes.failed} />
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
          <input readOnly value={asset.address ?? ''} {...stylex.props(text.figure, tones.ink, styles.input, styles.address)} />
        </Field>
        <Coins coins={coins} />
        <Total amount={coins.reduce((total, { amount }) => total + amount, 0)} />
        <Remove remove={remove} />
      </div>
    </>
  )
}
