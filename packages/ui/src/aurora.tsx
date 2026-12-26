import { useEffect, useRef } from 'react'
import type { ComponentProps } from 'react'

type Props = ComponentProps<'canvas'> & { palette: () => readonly string[] }

export function Aurora({ palette, ...props }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return

    let worker: Worker | null = null
    let ro: ResizeObserver | null = null
    let cancelled = false
    const dpr = (): number => Math.min(window.devicePixelRatio || 1, 2)

    // A canvas can only transfer to an OffscreenCanvas once; deferring lets
    // StrictMode's dev double-mount cancel the throwaway first pass.
    queueMicrotask(() => {
      if (cancelled) return
      worker = new Worker(new URL('./aurora.worker.ts', import.meta.url), {
        type: 'module',
      })
      const offscreen = canvas.transferControlToOffscreen()
      worker.postMessage(
        {
          type: 'init',
          canvas: offscreen,
          palette: palette(),
          width: canvas.clientWidth,
          height: canvas.clientHeight,
          dpr: dpr(),
        },
        [offscreen],
      )
      ro = new ResizeObserver(() => {
        worker?.postMessage({
          type: 'resize',
          width: canvas.clientWidth,
          height: canvas.clientHeight,
          dpr: dpr(),
        })
      })
      ro.observe(canvas)
    })

    return () => {
      cancelled = true
      ro?.disconnect()
      worker?.postMessage({ type: 'stop' })
      worker?.terminate()
    }
  }, [])

  return <canvas ref={ref} {...props} />
}
