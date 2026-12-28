import * as stylex from '@stylexjs/stylex'
import { useEffect, useRef } from 'react'
import { colors, lines, space } from './tokens.stylex'

export function Aurora({ palette }: { palette: () => readonly string[] }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return

    const dpr = (): number => Math.min(window.devicePixelRatio || 1, 2)
    const worker = new Worker(new URL('./aurora.worker.ts', import.meta.url), {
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
    const ro = new ResizeObserver(() => {
      worker.postMessage({
        type: 'resize',
        width: canvas.clientWidth,
        height: canvas.clientHeight,
        dpr: dpr(),
      })
    })
    ro.observe(canvas)

    return () => {
      ro.disconnect()
      worker.postMessage({ type: 'stop' })
      worker.terminate()
    }
  }, [palette])

  return (
    <>
      <canvas ref={ref} {...stylex.props(styles.fill)} />
      <div {...stylex.props(styles.fill, styles.fine)} />
      <div {...stylex.props(styles.fill, styles.coarse)} />
    </>
  )
}

const styles = stylex.create({
  fill: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  fine: {
    opacity: 0.22,
    mixBlendMode: 'multiply',
    backgroundImage: `repeating-linear-gradient(90deg, ${colors.cover} 0 ${lines.thin}, transparent ${lines.thin} ${lines.bold})`,
  },
  coarse: {
    backgroundImage: `repeating-linear-gradient(0deg, color-mix(in srgb, ${colors.lit} 5%, transparent) 0 ${lines.thin}, transparent ${lines.thin} ${space.tiny})`,
  },
})
