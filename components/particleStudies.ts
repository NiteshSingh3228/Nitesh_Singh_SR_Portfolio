import { pointPainter } from './SeismicTerrain'

const { sin, cos, PI } = Math

// Use an offscreen glyph mask only when the selected link changes. Particles
// retain their own positions between words, including during a rapid reversal.
export function createLettering() {
  const mask = document.createElement('canvas')
  mask.width = 480
  mask.height = 200
  const pen = mask.getContext('2d', { willReadFrequently: true })!
  const count = 8100
  const xy = new Float32Array(count * 2)
  const goal = new Float32Array(count * 2)
  let word = ''
  let start = 0
  let lastTime = 0
  function typeset(text: string, time: number) {
    pen.clearRect(0, 0, 480, 200)
    pen.font = 'bold 176px Arial, sans-serif'
    const size = Math.min(176, (176 * 420) / pen.measureText(text).width)
    pen.font = 'bold ' + size + 'px Arial, sans-serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(text, 240, 108)
    const pixels = pen.getImageData(0, 0, 480, 200).data
    const hits: number[] = []
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 128) hits.push(i / 4)
    }
    if (!hits.length) return
    for (let i = 0; i < count; i++) {
      const k = hits[Math.floor(((i * 0.618033989) % 1) * hits.length)]
      goal[2 * i] = (k % 480) - 240
      goal[2 * i + 1] = Math.floor(k / 480) - 100
    }
    if (!word) xy.set(goal)
    start = word ? time : time - 1
    word = text
  }

  return (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    x: number,
    y: number,
    text: string,
    brush: number,
  ) => {
    if (word !== text) typeset(text, time)
    const mix = 1 - Math.exp(-Math.min(0.08, time - lastTime) * 8)
    lastTime = time
    const scatter = sin(PI * Math.min(1, (time - start) * 1.65))
    const point = pointPainter(ctx)
    const scale = Math.min(w / 480, h / 200)
    const turn = 0.23 * sin(time * 0.7) + (x - 0.5) * 0.7
    const c = cos(turn),
      s = sin(turn)
    for (let i = 0; i < count; i++) {
      const k = i * 2
      xy[k] += (goal[k] - xy[k]) * mix
      xy[k + 1] += (goal[k + 1] - xy[k + 1]) * mix
      const depth = ((i % 17) - 8) * 2
      const dx = xy[k] - ((x - 0.5) * w) / scale
      const dy = xy[k + 1] - ((y - 0.5) * h) / scale
      const lift = brush * Math.exp(-(dx * dx + dy * dy) / 1700)
      const ox = xy[k] * c - depth * s + (scatter * 48 + lift * 86 + 1.6) * sin(i * 36 + time)
      const oy = xy[k + 1] + depth * (y - 0.5) + (scatter * 34 + lift * 53 + 1.6) * cos(i * 17 + time)
      const perspective = 680 / (680 - (xy[k] * s + depth * c))
      ctx.fillStyle = i % 5 === 0 ? '#fff' : '#96d8ff'
      ctx.globalAlpha = 0.53 + 0.28 * sin(i + time) + depth * 0.008
      point(
        w / 2 + ox * scale * perspective,
        h / 2 + oy * scale * perspective,
        scale * (1.16 + depth * 0.02 + 0.48 * lift),
      )
    }
    ctx.globalAlpha = 1
  }
}

// The final layer has one node per linked example. A change of skill
// redistributes the intermediate nodes while preserving the selected links.
export function network(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  x: number,
  y: number,
  label: string,
  links: number,
) {
  const seed = Array.from(label).reduce((n, char) => n + char.charCodeAt(0), 0)
  const layers = [4 + (seed % 3), 7, 6, Math.max(1, links)]
  const point = pointPainter(ctx)
  const nodes = layers.map((count, i) =>
    Array.from({ length: count }, (_, j) => {
      const phase = time * 0.52 + j * 1.3 + i + seed
      const k = j - (count - 1) / 2
      return {
        x: w * (0.1 + (0.8 * i) / 3) + 9 * cos(phase) + (x - 0.5) * k * 9,
        y: h * (0.5 + 0.122 * k) + 6 * sin(phase) + (y - 0.5) * (i - 1.5) * 18,
      }
    }),
  )
  ctx.lineWidth = 0.8
  for (let layer = 1; layer < nodes.length; layer++) {
    nodes[layer - 1].forEach((a, i) =>
      nodes[layer].forEach((b, j) => {
        const flow = (time * 0.4 + (i * 7 + j + seed) * 0.618) % 1
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.strokeStyle = 'rgba(145,207,255,.19)'
        ctx.stroke()
        ctx.fillStyle = '#c8edff'
        ctx.globalAlpha = sin(PI * flow) ** 2
        point(a.x + (b.x - a.x) * flow, a.y + (b.y - a.y) * flow, 2.4)
        ctx.globalAlpha = 1
      }),
    )
  }
  for (const node of nodes.flat()) {
    ctx.fillStyle = '#8bdeff26'
    point(node.x, node.y, 16)
    ctx.fillStyle = '#d9f5ff'
    point(node.x, node.y, 5)
  }
}
