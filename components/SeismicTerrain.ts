// The kit's asymmetric elevation field, sampled in strips from back to front.
const { sin, cos, exp, PI } = Math

// Fractional coverage lets particles follow curves without stepping a pixel at
// a time. Only larger highlights need a circular path.
export function pointPainter(g: CanvasRenderingContext2D) {
  const pixel = 1 / g.getTransform().a
  return (x: number, y: number, diameter: number) => {
    const size = Math.max(pixel, diameter)
    if (size <= 3.25 * pixel) {
      g.fillRect(x - size / 2, y - size / 2, size, size)
      return
    }
    g.beginPath()
    g.arc(x, y, size / 2, 0, 2 * PI)
    g.fill()
  }
}

export function elevation(u: number, v: number, t: number, x: number, z: number) {
  const r = Math.sqrt((u - x) ** 2 + (v - z) ** 2 * 0.64)
  const a =
    sin(u * 13 + v * 6 + t * 0.4) + 0.44 * cos(25 * u - 16 * v + t * 0.5) + 0.18 * sin(50 * u + v * 29)
  const peak = exp(-17 * (u - 0.56) ** 2 - 10 * (v - 0.45) ** 2)
  return peak * (0.29 + 0.107 * a) + 0.128 * sin(43 * r - t * 3) * exp(-4 * r) + 0.038 * a
}

export function terrain(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  x: number,
  z: number,
  rain: boolean,
  weak: boolean,
) {
  const scale = Math.min(w * 0.73, h * 0.94)
  const rows = weak ? 62 : 106
  const samples = weak ? 240 : 440
  const point = pointPainter(g)
  const sky = g.createRadialGradient(w * 0.53, h * 0.47, 0, w * 0.54, h * 0.45, w * 0.52)
  sky.addColorStop(0, rain ? '#164244' : '#103730')
  sky.addColorStop(1, 'rgba(8,15,18,0)')
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#87ffcf'
  for (let i = 0; i < (weak ? 85 : 230); i++) {
    const a = (i * 0.618034) % 1
    const b = (i * i * 0.04381 + 0.02) % 1
    g.globalAlpha = 0.25 + 0.22 * cos(i + t * 0.7)
    if (rain) g.fillRect(a * w, ((b + t * 0.4) % 1) * h, 1.35, 8)
    else point(a * w, (b * 0.67 + 0.006 * sin(t + i)) * h, 1.25)
  }
  g.globalAlpha = 1
  const dots = new Float32Array((samples / 5 + 1) * 2)
  for (let j = 0; j <= rows; j++) {
    const v = j / rows
    const fade = sin(PI * v) ** 0.55
    const path = new Path2D()
    let n = 0
    for (let i = 0; i <= samples; i++) {
      const u = i / samples
      const sx = w * (0.5 + (u - 0.5) * (0.88 + v * 0.3) + 0.13 * (v - 0.5))
      const sy = h * 0.57 + scale * ((v - 0.5) * 0.65 - elevation(u, v, t, x, z))
      path.lineTo(sx, sy)
      if (i % 5 === 0) {
        dots[n++] = sx
        dots[n++] = sy
      }
    }
    const fill = new Path2D(path)
    fill.lineTo(2 * w, h + 20)
    fill.lineTo(-w, h + 20)
    g.fillStyle = '#090f12'
    g.fill(fill)
    g.strokeStyle = 'rgba(99,244,202,' + fade * (0.56 + 0.22 * cos(v * 23 - t * 1.5)) + ')'
    g.lineWidth = weak ? 0.8 : 0.95
    g.stroke(path)
    g.fillStyle = 'rgba(202,255,240,' + fade + ')'
    for (let i = 0; i < n; i += 2) {
      const glint = Math.max(0, cos(i * 0.07 - j * 0.18 - t * 1.6)) ** 12
      point(dots[i], dots[i + 1], 1.32 + glint * 0.85)
    }
  }
  if (rain) {
    const fog = g.createLinearGradient(0, 0, 0, h)
    fog.addColorStop(0, 'transparent')
    fog.addColorStop(0.55, 'rgba(44,88,88,.38)')
    fog.addColorStop(0.92, '#080f12')
    g.fillStyle = fog
    g.fillRect(0, 0, w, h)
  }
}

export function signature(g: CanvasRenderingContext2D, w: number, h: number, progress: number) {
  const point = pointPainter(g)
  const strokes = [
    [
      [4, 29],
      [9, 4],
    ],
    [
      [9, 4],
      [23, 29],
    ],
    [
      [23, 29],
      [28, 4],
    ],
    [
      [51, 5],
      [36, 5],
    ],
    [
      [36, 5],
      [33, 15],
    ],
    [
      [33, 15],
      [48, 17],
    ],
    [
      [48, 17],
      [45, 28],
    ],
    [
      [45, 28],
      [29, 28],
    ],
  ]
  g.fillStyle = '#80f5cb'
  for (let i = 0; i < 320; i++) {
    const [a, b] = strokes[i % strokes.length]
    const u = i / 320
    const x = (a[0] + (b[0] - a[0]) * u) / 55
    const y = (a[1] + (b[1] - a[1]) * u) / 33
    point(
      w * (u + progress * (x - u)),
      h * ((0.5 - elevation(u, (i % 8) / 8, 1, 0.53, 0.54)) * (1 - progress) + progress * y),
      1.8,
    )
  }
}
