import { useState } from 'react'

export type Fold = ReturnType<typeof useFold>

export function useFold(all = false) {
  const [opens, setOpens] = useState<Record<string, boolean>>({})
  return (key: string, usual: boolean) => {
    const open = opens[key] ?? (usual || all)
    return { open, pick: () => setOpens({ ...opens, [key]: !open }) }
  }
}
