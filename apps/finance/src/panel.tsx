import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Drawer, Foot, Heading } from '@salad/ui/drawer'
import { Area, Field, Fields, Input, Note, TextEdit } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useMutation } from '@salad/state/query'
import { parseResponse } from 'hono/client'
import { useState, type ReactNode } from 'react'
import { Card } from './card'
import { api, useCharges, useEdit, useSave, type useAccounts } from './client'
import { Address, Cents, Coins, Crypto, Held } from './coins'
import { short } from './dates'
import { sentence, sum } from './flows'
import { Form, Remove, Result, Stack, Total, Value, type Counted } from './form'
import { Bar, Mask, Pending, Row } from './list'
import { useLogo } from './logo'
import { quantity } from './money'
import { Balance, Months } from './past'
import { settings } from './settings'
import { Top } from './top'

const { notes } = settings

const kinds = Object.entries(settings.kinds)
  .map(([key, { label }]) => ({ key, label }))
  .filter(({ label }, index, all) => all.findIndex((other) => other.label === label) === index)

export type Asset = NonNullable<ReturnType<typeof useAccounts>['data']>[number]

export function Panel({
  open,
  asset,
  assets,
  bank,
  back,
  close,
  children,
}: {
  open: boolean
  asset: Asset | undefined
  assets: Asset[]
  bank: () => void
  back: (() => void) | undefined
  close: () => void
  children?: ReactNode
}) {
  return (
    <Drawer open={open} close={close}>
      {children}
      {!asset && !children && <Add assets={assets} bank={bank} close={close} />}
      {asset?.address && <Coin key={asset.id} asset={asset} coins={assets.filter(({ connection }) => connection === asset.connection)} back={back} close={close} />}
      {asset?.connection && !asset.address && (asset.type === settings.pair.card ? <Card key={asset.id} id={asset.id} close={close} /> : <Bank key={asset.id} asset={asset} back={back} close={close} />)}
      {asset && !asset.connection && <Edit key={asset.id} asset={asset} close={close} />}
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
      <Result name="Bank or brokerage" label="Plaid" pick={bank} />
      <Result name="Crypto" label="Wallet or amount" pick={() => setStep('crypto')} />
      <Result name="Manual" label="Cash, anything else" pick={() => setStep('manual')} />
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
        <Input
          required
          pattern=".*\S.*"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setSite(null)
          }}
        />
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

  const amount = asset.held ?? Math.abs(asset.amount)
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
      <Top title={asset.name} sub={settings.kinds[asset.type]?.label ?? asset.type} logo={logo} amount={asset.amount}>
        <Balance id={asset.id} />
      </Top>
      <Stack>
        {!asset.coin && (
          <Field label="Name">
            <TextEdit value={asset.name} save={(name) => write({ name }, { name: asset.name })} />
          </Field>
        )}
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
            {asset.cents !== null && <Cents amount={asset.cents} save={(cents) => edit(put({ amount, cents }), put({ amount, cents: asset.cents }))} />}
          </>
        )}
      </Stack>
      <Remove pick={() => remove.mutate()} busy={remove.isPending} />
    </>
  )
}

function Bank({ asset, back, close }: { asset: Asset; back: (() => void) | undefined; close: () => void }) {
  const logo = useLogo({ ...asset, id: asset.bundle })
  const rows = (useCharges().data ?? []).filter(({ card }) => card === asset.id).map((row) => ({ ...row, amount: -row.amount }))
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param: { id: asset.id } })), close)
  if (logo.search) return logo.search

  return (
    <>
      <Top title={asset.name} sub={asset.institution} logo={logo} amount={asset.amount} pills={asset.mask && <Mask mask={asset.mask} />} back={back}>
        <Balance id={asset.id} />
      </Top>
      <Stack>
        <Months rows={rows}>
          {(row) => (
            <Row
              key={row.id}
              image={row.image}
              name={row.name}
              sub={<span {...stylex.props(tones.soft)}>{short(row.day)}</span>}
              digits={row.pending ? <Pending /> : <Pill>{sentence(row.category)}</Pill>}
              amount={row.amount}
            />
          )}
        </Months>
      </Stack>
      <Remove pick={() => remove.mutate()} busy={remove.isPending} />
    </>
  )
}

function Coin({ asset, coins, back, close }: { asset: Asset; coins: Asset[]; back: (() => void) | undefined; close: () => void }) {
  const [whole, setWhole] = useState(false)
  const logo = useLogo({ ...asset, id: asset.bundle })
  if (logo.search) return logo.search
  if (whole) return <Wallet asset={asset} coins={coins} back={() => setWhole(false)} close={close} />

  return (
    <>
      <Top
        title={asset.name}
        sub="Coin"
        back={back}
        logo={logo}
        amount={asset.amount}
        pills={
          <>
            <Pill>
              {quantity.format(asset.held ?? 0)} {asset.ticker}
            </Pill>
            {asset.mask && <Mask network={asset.network} mask={asset.mask} />}
          </>
        }
      >
        <Balance id={asset.id} />
      </Top>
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
      <Top title="Wallet" sub={`${coins.length} ${coins.length === 1 ? 'coin' : 'coins'}`} amount={sum(coins)} pills={asset.mask && <Mask mask={asset.mask} />} back={back}>
        {coins.length > 1 && <Bar parts={coins.toSorted((a, b) => b.amount - a.amount).map(({ id, name, amount }, fill) => ({ value: id, label: name, amount, fill }))} />}
      </Top>
      <Stack>
        <Address readOnly value={asset.address ?? ''} />
        <Coins coins={coins} />
      </Stack>
      <Remove label="Remove wallet" pick={() => remove.mutate()} busy={remove.isPending} />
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
    color: colors.accent,
  },
})
