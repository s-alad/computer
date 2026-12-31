import { useState } from 'react'

export type Fold = ReturnType<typeof useFold>

export function useFold(all = false, kept?: string) {
  const [opens, setOpens] = useState<Record<string, boolean>>(() => JSON.parse((kept && localStorage.getItem(kept)) ?? '{}'))
  return (key: string, usual = true) => {
    const open = opens[key] ?? (usual || all)
    return {
      open,
      pick: () => {
        const next = { ...opens, [key]: !open }
        if (kept) localStorage.setItem(kept, JSON.stringify(next))
        setOpens(next)
      },
    }
  }
}
