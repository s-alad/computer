import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Drawer, Heading } from '@salad/ui/drawer'
import { Area, Field, Fields, Input, Note } from '@salad/ui/field'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useMutation } from '@tanstack/react-query'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { api, useSave } from './client'
import { Address, Coins, Crypto, Held } from './coins'
import { Form, Remove, Save, Stack, Total, Value, Way } from './form'
import { useLogo } from './logo'
import { settings } from './settings'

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
  bundle: string
  site: string | null
  logo: string | null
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
    <Drawer open={open} close={close}>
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
      <Way name="Bank or brokerage" hint="Plaid" pick={bank} />
      <Way name="Crypto" hint="Wallet or amount" pick={() => setStep('crypto')} />
      <Way name="Manual" hint="Cash, anything else" pick={() => setStep('manual')} />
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
      <Fields label="Kind">
        <div {...stylex.props(styles.kinds)}>
          <Choice
            label="Kind"
            options={[...kinds, ...added]}
            value={own ? undefined : type}
            change={(type) => {
              setOwn('')
              setType(type)
            }}
            style={styles.contents}
          />
          <input
            aria-label="New kind"
            placeholder="+"
            maxLength={settings.name.long}
            autoComplete="off"
            value={own}
            onChange={(event) => setOwn(event.target.value)}
            {...stylex.props(text.action, tones.quiet, looks.tab, styles.own, own !== '' && looks.chosen)}
          />
        </div>
      </Fields>
      <Context value={context} change={setContext} />
      <Price name={name} context={context} amount={amount} change={setAmount} brand={setSite} />
      <Save label="Add" pending={add.isPending} note={add.isError && notes.failed} />
    </Form>
  )
}

const Name = ({ value, change }: { value: string; change: (value: string) => void }) => (
  <Field label="Name">
    <Input required pattern=".*\S.*" value={value} onChange={(event) => change(event.target.value)} />
  </Field>
)

const Context = ({ value, change }: { value: string; change: (value: string) => void }) => (
  <Field label="Context">
    <Area value={value} onChange={(event) => change(event.target.value)} />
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
        <Button look="bare" disabled={look.isPending || !name.trim()} onClick={() => look.mutate({ name, context })} style={styles.look}>
          {look.isPending ? notes.looking : found?.value ? 'Look again' : 'Look up'}
        </Button>
      </Value>
      <Note>{note}</Note>
    </>
  )
}

function Edit({ asset, close }: { asset: Asset; close: () => void }) {
  const held = asset.held === null ? undefined : Number(asset.held)
  const [amount, setAmount] = useState<number | null>(held ?? Math.abs(asset.amount))
  const [name, setName] = useState(asset.name)
  const [context, setContext] = useState(asset.context)
  const [site, setSite] = useState<string | null>(null)
  const logo = useLogo({ ...asset, id: asset.bundle, site: asset.site ?? site })
  const param = { id: asset.id }
  const save = useSave(() => parseResponse(api.assets[':id'].$put({ param, json: { name, context, site, amount } })), close)
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param })), close)
  if (logo.search) return logo.search

  return (
    <Form title={asset.name} save={() => save.mutate()}>
      {held === undefined ? (
        <>
          <Name value={name} change={setName} />
          {logo.field}
          <Context value={context} change={setContext} />
          <Price name={name} context={context} amount={amount} change={setAmount} brand={setSite} />
        </>
      ) : (
        <>
          {logo.field}
          <Held ticker={asset.ticker} amount={amount} change={setAmount} />
          {held > 0 && <Total amount={((amount ?? 0) * asset.amount) / held} />}
        </>
      )}
      <Stack tight>
        <Save label="Save" pending={save.isPending || remove.isPending} note={(save.isError || remove.isError) && notes.failed} />
        <Remove remove={remove} />
      </Stack>
    </Form>
  )
}

function Bank({ asset, close }: { asset: Asset; close: () => void }) {
  const logo = useLogo({ ...asset, id: asset.bundle })
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param: { id: asset.id } })), close)
  if (logo.search) return logo.search

  return (
    <>
      <Heading title={asset.name} />
      <Stack>
        {logo.field}
        <Total amount={asset.amount} />
        <Remove remove={remove} />
      </Stack>
    </>
  )
}

function Wallet({ asset, coins, close }: { asset: Asset; coins: Asset[]; close: () => void }) {
  const logo = useLogo({ ...asset, id: asset.bundle, label: `${asset.name} logo` })
  const remove = useSave(() => parseResponse(api.wallets[':id'].$delete({ param: { id: asset.connection! } })), close)
  if (logo.search) return logo.search

  return (
    <>
      <Heading title="Wallet" />
      <Stack>
        <Address readOnly value={asset.address ?? ''} />
        {logo.field}
        <Coins coins={coins} />
        <Total amount={coins.reduce((total, { amount }) => total + amount, 0)} />
        <Remove remove={remove} />
      </Stack>
    </>
  )
}

const styles = stylex.create({
  kinds: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.tiny,
  },
  contents: { display: 'contents' },
  own: {
    boxSizing: 'border-box',
    fieldSizing: 'content',
    maxWidth: '100%',
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: 'text',
  },
  look: {
    flexShrink: 0,
    color: { default: colors.accent, ':disabled': colors.quiet },
  },
})
