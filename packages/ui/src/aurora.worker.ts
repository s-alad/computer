type Size = { width: number; height: number; dpr: number }

const cell = 20
const lattice = 4
const block = cell / 2
const fps = 14

self.onmessage = ({ data: { canvas, palette } }: MessageEvent<{ canvas: OffscreenCanvas; palette: readonly string[] }>) => {
  const colors = ramp(palette)
  let paint: ReturnType<typeof painter>
  let turn = 0
  let last = 0
  self.onmessage = ({ data }: MessageEvent<Size>) => {
    paint = painter(canvas, colors, data)
    paint(turn)
  }
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop)
    if (now - last < 1000 / fps) return
    last = now
    paint?.(++turn)
  })
}

const hash = (x: number, y: number) => {
  const wave = Math.sin(x * 127.1 + y * 311.7 + 0.37) * 43758.5453
  return wave - Math.floor(wave)
}

const blend = (a: number, b: number, c: number, d: number, u: number, v: number) => a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v

const ease = (part: number) => part * part * (3 - 2 * part)

const noise = (x: number, y: number) => {
  const left = Math.floor(x)
  const top = Math.floor(y)
  return blend(hash(left, top), hash(left + 1, top), hash(left, top + 1), hash(left + 1, top + 1), ease(x - left), ease(y - top))
}

const cloud = (x: number, y: number) =>
  (0.5 * noise(x, y) + 0.25 * noise(x * 2.03, y * 2.03) + 0.125 * noise(x * 4.1209, y * 4.1209) + 0.0625 * noise(x * 8.365427, y * 8.365427)) / 0.9375

function ramp(palette: readonly string[]) {
  const stops = palette.slice(0, 8).map((hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)))
  return Uint8ClampedArray.from({ length: 256 * 3 }, (_, index) => {
    const place = (Math.floor(index / 3) / 255) * (stops.length - 1)
    const stop = Math.min(stops.length - 2, Math.floor(place))
    const [low, high] = [stops[stop]![index % 3]!, stops[stop + 1]![index % 3]!]
    return low + (high - low) * (place - stop)
  })
}

function painter(canvas: OffscreenCanvas, colors: Uint8ClampedArray, { width, height, dpr }: Size) {
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const context = canvas.getContext('2d')!
  const small = new OffscreenCanvas(Math.max(4, Math.round(canvas.width / (dpr * 2))), Math.max(4, Math.round(canvas.height / (dpr * 2))))
  const { width: wide, height: tall } = small
  const pixels = small.getContext('2d')!
  const image = pixels.createImageData(wide, tall)
  const { data } = image
  const columns = Math.ceil(wide / lattice) + 1
  const rows = Math.ceil(tall / lattice) + 1
  const field = new Float32Array(columns * rows)
  const across = Math.ceil(wide / block)
  const blocks = new Float32Array(across * Math.ceil(tall / block))
  const stretch = (wide / tall) * 0.55
  let grain = 2463534242

  const sample = (x: number, y: number) => {
    const across = Math.min(columns - 1.001, x / lattice)
    const down = Math.min(rows - 1.001, y / lattice)
    const left = Math.floor(across)
    const top = Math.floor(down)
    const at = top * columns + left
    return blend(field[at]!, field[at + 1]!, field[at + columns]!, field[at + columns + 1]!, across - left, down - top)
  }

  const lines = (color: string, start: number) => {
    context.fillStyle = color
    for (let x = start; x < canvas.width; x += cell * dpr) context.fillRect(x, 0, dpr, canvas.height)
    for (let y = start; y < canvas.height; y += cell * dpr) context.fillRect(0, y, canvas.width, dpr)
  }

  return (turn: number) => {
    const time = turn * 0.02
    field.forEach((_, at) => {
      const x = ((at % columns) * lattice) / wide
      const y = (Math.floor(at / columns) * lattice) / tall
      const [px, py] = [x * 2.6 * stretch, y * 2.2]
      const drift = 1.7 * (cloud(px * 0.7 + time * 0.45, py * 0.7 - time * 0.12) - 0.5)
      const sway = 1.7 * (cloud(px * 0.7 + 5.2, py * 0.7 + 1.3 + time * 0.18) - 0.5)
      const base = 0.15 + 0.7 * (y * 0.75 + x * 0.25) - 0.25 * Math.sin(y * 3.1 - x * 1.4 + time * 0.4)
      field[at] = Math.max(0, Math.min(1, 0.55 * ((cloud(px + drift + time * 0.3, py * 0.55 + sway) - 0.2) / 0.6) + 0.45 * base))
    })
    blocks.forEach((_, at) => {
      const x = ((at % across) + 0.5) * block
      const y = (Math.floor(at / across) + 0.5) * block
      const near = sample(x, y)
      const mask = cloud((x / wide) * 1.6 * stretch + 3.1 + time * 0.08, (y / tall) * 1.6 + 7.7 - time * 0.05)
      blocks[at] = mask > 0.56 || (mask > 0.5 && Math.abs(near - 0.5) < 0.12) ? Math.floor(near * 11) / 11 + 0.045 : -1
    })
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        const flat = blocks[Math.floor(y / block) * across + Math.floor(x / block)]!
        const color = Math.max(0, Math.min(255, Math.round((flat < 0 ? sample(x, y) : flat) * 255))) * 3
        grain ^= grain << 13
        grain ^= grain >>> 17
        grain ^= grain << 5
        const speck = ((grain & 255) - 128) * 0.16
        const at = (y * wide + x) * 4
        for (let part = 0; part < 3; part++) data[at + part] = colors[color + part]! + speck
        data[at + 3] = 255
      }
    }
    pixels.putImageData(image, 0, 0)
    context.drawImage(small, 0, 0, canvas.width, canvas.height)
    lines('rgba(255,255,255,0.075)', 0)
    lines('rgba(0,0,0,0.10)', dpr)
  }
}
