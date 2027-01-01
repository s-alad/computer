import { Choice } from '@salad/ui/choice'
import { Pill } from '@salad/ui/pill'
import { space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useState } from 'react'
import { useCategories } from './client'
import { code, moved, sentence, type Charge, type Sort } from './flows'
import { useFold } from './fold'
import { Result, Search } from './form'
import { Section, Sections } from './list'
import { settings } from './settings'

const same = (one: Sort) => (other: Sort) => one.category === other.category && one.kind === other.kind

export function useSort({ category, kind, counted }: Sort & { counted?: boolean }, save: (rule: Partial<Charge['own']>) => void) {
  const [picking, setPicking] = useState(false)
  const known = useCategories().data ?? []
  const fold = useFold()
  const now = { category, kind }
  const all = [now, ...known].filter((row, index, rows) => rows.findIndex(same(row)) === index)
  const pick = (next: Sort) => {
    setPicking(false)
    save({ ...next, ...(next.category !== category && { counted: !moved(next.category) }) })
  }
  const show = (row: Sort, label?: string) => <Result key={`${row.category} ${row.kind}`} on={same(row)(now)} name={sentence(row.kind)} label={label} pick={() => pick(row)} />

  return {
    pill: (
      <Pill title="Change category" pick={() => setPicking(true)}>
        {counted === false ? 'Not counted' : sentence(kind === settings.uncategorized ? category : kind)}
      </Pill>
    ),
    search: picking && (
      <Search
        title="Category"
        scope={`${category} ${kind}`}
        hint="Find or type a kind"
        find={async (text) => {
          const typed = code(text)
          const near = all.filter(({ category, kind }) => `${category} ${kind}`.includes(typed))
          return near.some(({ kind }) => kind === typed) ? near : [...near, { category, kind: text }]
        }}
        back={() => setPicking(false)}
        lead={
          counted !== undefined && (
            <Choice
              label="Counts as"
              options={[
                { key: 'true', label: category === settings.income ? 'Income' : 'Spending' },
                { key: 'false', label: 'Not counted' },
              ]}
              value={String(counted)}
              change={(key) => save({ counted: key === 'true' })}
            />
          )
        }
        empty={
          <Sections>
            {[...Map.groupBy(all, ({ category }) => category)].map(([name, rows]) => (
              <Section key={name} name={sentence(name)} {...fold(name, name === category)}>
                <div {...stylex.props(styles.kinds)}>{rows.map((row) => show(row))}</div>
              </Section>
            ))}
          </Sections>
        }
      >
        {(row) => show(row, all.some(same(row)) ? sentence(row.category) : `New in ${sentence(row.category)}`)}
      </Search>
    ),
  }
}

const styles = stylex.create({
  kinds: {
    gridColumn: '1 / -1',
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    paddingInline: space.medium,
  },
})
