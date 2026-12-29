import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Drawer, Foot, Heading } from '@salad/ui/drawer'
import { Fact } from '@salad/ui/fact'
import { Area, Field, Fields, Input, Note, TextEdit } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useMutation } from '@salad/state/query'
import { parseResponse } from 'hono/client'
import { useState } from 'react'
import { useCard } from './card'
import { api, useEdit, useSave } from './client'
import { Address, Cents, Coins, Crypto, Held } from './coins'
import { Form, Remove, Stack, Total, Value, Way, type Counted } from './form'
import { Mask } from './list'
import { useLogo } from './logo'
import { money, quantity } from './money'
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
  image: string | null
  card: string | null
  face: string | null
  coin: string | null
  ticker: string | null
  held: string | null
  cents: string | null
  network: string | null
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
      {asset?.address && <Coin asset={asset} coins={assets.filter(({ connection }) => connection === asset.connection)} close={close} />}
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
  const [cents, setCents] = useState<number | null>(settings.points.cents)
  const points = (own.trim().toLowerCase() || type) === settings.points.kind
  const add = useSave(() => parseResponse(api.assets.$post({ json: { name, type: own.trim() || type, context, site, amount, cents: points ? cents : undefined } })), close)
  const added = [...new Set(assets.map(({ type }) => type))].filter((type) => !settings.kinds[type]).toSorted().map((type) => ({ key: type, label: type }))

  return (
    <Form title="Manual" back={back} save={() => add.mutate()}>
      <Field label="Name">
        <Input required pattern=".*\S.*" value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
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
      {points ? (
        <>
          <Held ticker={settings.points.kind} amount={amount} change={setAmount} />
          <Cents amount={cents} change={setCents} />
          <Total amount={((amount ?? 0) * (cents ?? 0)) / 100} />
        </>
      ) : (
        <>
          <Field label="Context">
            <Area value={context} onChange={(event) => setContext(event.target.value)} />
          </Field>
          <Price
            name={name}
            context={context}
            amount={amount}
            change={setAmount}
            found={(amount, site) => {
              setAmount(amount)
              setSite(site)
            }}
          />
        </>
      )}
      <Button type="submit" disabled={add.isPending}>
        Add
      </Button>
    </Form>
  )
}

function Price({
  name,
  context,
  found,
  ...props
}: Counted & {
  name: string
  context: string
  found: (amount: number, site: string | null) => void
}) {
  const look = useMutation({
    mutationFn: (json: { name: string; context: string }) => parseResponse(api.lookup.$post({ json })),
    onSuccess: ({ value, site }) => {
      if (value) found(value, site)
    },
  })
  const current = look.variables?.name === name && look.variables.context === context
  const price = current ? look.data : undefined
  const note = current && look.isError ? notes.lookup : price && (price.value ? price.rough && notes.rough : notes.unsure)

  return (
    <>
      <Value {...props}>
        <Button look="bare" disabled={look.isPending || !name.trim()} onClick={() => look.mutate({ name, context })} style={styles.look}>
          {look.isPending ? notes.looking : price?.value ? 'Look again' : 'Look up'}
        </Button>
      </Value>
      <Note>{note}</Note>
    </>
  )
}

function Edit({ asset, close }: { asset: Asset; close: () => void }) {
  const [words, setWords] = useState({ name: asset.name, context: asset.context })
  const logo = useLogo({ ...asset, id: asset.bundle })
  const edit = useEdit()
  const param = { id: asset.id }
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param })), close)
  if (logo.search) return logo.search

  const amount = asset.held === null ? Math.abs(asset.amount) : Number(asset.held)
  const put = (json: Parameters<(typeof api.assets)[':id']['$put']>[0]['json']) => () => parseResponse(api.assets[':id'].$put({ param, json }))
  const write = (next: Partial<typeof words>, last: Partial<typeof words>) => {
    setWords({ ...words, ...next })
    return edit(put(next), () => {
      setWords((words) => ({ ...words, ...last }))
      return put(last)()
    })
  }
  const value = (next: number, site?: string | null) => edit(put({ amount: next, site }), put({ amount }))

  return (
    <>
      <Heading title={asset.name} />
      <Stack>
        {!asset.coin && (
          <Field label="Name">
            <TextEdit value={asset.name} save={(name) => write({ name }, { name: asset.name })} />
          </Field>
        )}
        {logo.field}
        {asset.held === null ? (
          <>
            <Field label="Context">
              <TextEdit tall optional value={asset.context} save={(context) => write({ context }, { context: asset.context })} />
            </Field>
            <Price {...words} amount={amount} save={value} found={value} />
          </>
        ) : (
          <>
            <Held ticker={asset.ticker} amount={amount} save={value} />
            {asset.cents !== null && <Cents amount={Number(asset.cents)} save={(cents) => edit(put({ amount, cents }), put({ amount, cents: asset.cents }))} />}
            <Total amount={asset.amount} />
          </>
        )}
        <Remove pick={() => remove.mutate()} busy={remove.isPending} />
      </Stack>
    </>
  )
}

function Bank({ asset, close }: { asset: Asset; close: () => void }) {
  const logo = useLogo({ ...asset, id: asset.bundle })
  const card = useCard(asset)
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param: { id: asset.id } })), close)
  if (logo.search || card.search) return logo.search || card.search

  return (
    <>
      <Heading title={asset.name} />
      <Stack>
        {logo.field}
        {asset.type === settings.pair.card && card.field}
        <Total amount={asset.amount} />
        <Remove pick={() => remove.mutate()} busy={remove.isPending} />
      </Stack>
    </>
  )
}

function Coin({ asset, coins, close }: { asset: Asset; coins: Asset[]; close: () => void }) {
  const [whole, setWhole] = useState(false)
  const logo = useLogo({ ...asset, id: asset.bundle })
  if (logo.search) return logo.search
  if (whole) return <Wallet asset={asset} coins={coins} back={() => setWhole(false)} close={close} />

  return (
    <>
      <Heading title={asset.name} />
      <Stack>
        {logo.field}
        <div>
          <Fact faint label="Network">
            <Pill>{asset.network}</Pill>
          </Fact>
          <Fact faint label="Wallet">
            <Mask mask={asset.address!.slice(-4)} />
          </Fact>
          <Fact faint label="Amount">
            {quantity.format(Number(asset.held))} {asset.ticker}
          </Fact>
          <Fact faint label="Value">
            {money(asset.amount)}
          </Fact>
        </div>
      </Stack>
      <Foot>
        <Button look="line" onClick={() => setWhole(true)}>
          Open wallet
        </Button>
      </Foot>
    </>
  )
}

function Wallet({ asset, coins, back, close }: { asset: Asset; coins: Asset[]; back: () => void; close: () => void }) {
  const remove = useSave(() => parseResponse(api.wallets[':id'].$delete({ param: { id: asset.connection! } })), close)

  return (
    <>
      <Heading title="Wallet" back={back} />
      <Stack>
        <Address readOnly value={asset.address ?? ''} />
        <Coins coins={coins} />
        <Remove label="Remove wallet" pick={() => remove.mutate()} busy={remove.isPending} />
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
