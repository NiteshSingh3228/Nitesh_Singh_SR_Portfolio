import { pointPainter } from './SeismicTerrain'

type Point = [number, number, number]
type Pixel = [number, number]
type Context = CanvasRenderingContext2D
const { abs, sin, cos, PI, min, max } = Math

// Wrap the visible faces of each cushion in a rounded, evenly sampled lattice.
// Keep the stitches and the silhouette samples in object space as the view turns.
function cushion(
  width: number,
  height: number,
  depth: number,
  shape: (x: number, y: number, z: number) => Point,
) {
  const dots: { p: Point; light: number; seam: boolean }[] = []
  const outlines: Point[][] = []
  const mesh: Point[][] = []
  // Depth is foreshortened by the camera, so it needs fewer samples.
  const samples = [width / 11, height / 11, depth / 18].map((size) => Math.ceil(size) * 4)
  for (let face = 0; face < 3; face++) {
    const a = (face + 1) % 3,
      b = (face + 2) % 3
    const columns = samples[a]
    const rows = samples[b]
    const first = dots.length
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const u = (i * 2) / columns - 1,
          v = (j * 2) / rows - 1
        const surface: Point = [1, 1, 1]
        surface[a] = u
        surface[b] = v
        const radius = 0.5 / (1 + abs(u) ** 5 + abs(v) ** 5) ** (1 / 5)
        const [x, y, z] = surface
        const p = shape(x * width * radius, y * height * radius, z * depth * radius)
        const seam = i === 0 || i === columns || j === 0 || j === rows
        const edge = max(abs(u), abs(v))
        const light =
          (face === 1 ? 0.39 : face === 2 ? 0.24 : 0.17) +
          edge ** 5 * 0.2 +
          (i % 4 === 0 || j % 4 === 0 ? 0.26 : 0)
        dots.push({ p, light, seam })
      }
    }
    // Trace this face once. Its curved perimeter can then mask the cushions behind it.
    const at = (i: number, j: number) => dots[first + j * (columns + 1) + i].p
    for (let i = 4; i < columns; i += 4) mesh.push(Array.from({ length: rows + 1 }, (_, j) => at(i, j)))
    for (let j = 4; j < rows; j += 4) mesh.push(Array.from({ length: columns + 1 }, (_, i) => at(i, j)))
    const faceEdge: Point[] = []
    for (let i = 0; i < columns; i++) faceEdge.push(at(i, 0))
    for (let j = 0; j < rows; j++) faceEdge.push(at(columns, j))
    for (let i = columns; i > 0; i--) faceEdge.push(at(i, rows))
    for (let j = rows; j > 0; j--) faceEdge.push(at(0, j))
    outlines.push(faceEdge)
  }
  return { dots, outlines, mesh }
}

function makeChair() {
  const arm = (side: number) =>
    cushion(32, 64, 133, (x, y, z) => {
      const lift = max(0, -z / 65) ** 2
      return [side * (74 + 0.1 * y) + x, 83 + y + (y + 32) * 0.45 * lift, z + 3]
    })
  return [
    cushion(171, 22, 132, (x, y, z) => [x, 55 + y, z]),
    arm(-1),
    cushion(167, 119, 38, (x, y, z) => [
      x * (1 + y * 0.0006),
      124 + y,
      z - 53 - y * 0.16 + 8 * (x / 83) ** 2,
    ]),
    cushion(129, 34, 115, (x, y, z) => [x, 74 + y, z + 16]),
    arm(1),
  ]
}

function guides(g: Context, w: number, h: number, chair: boolean) {
  const floor = chair ? h * 0.813 : h * 0.76
  g.save()
  g.scale(w, h)
  const glow = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5)
  glow.addColorStop(0, '#13daa644')
  glow.addColorStop(1, '#13daa600')
  g.fillStyle = glow
  g.fillRect(0, 0, 1, 1)
  g.restore()
  g.lineWidth = 0.85
  for (let i = -5; i <= 5; i++) {
    g.strokeStyle = `rgba(76,234,201,${0.48 - 0.084 * abs(i)})`
    g.beginPath()
    for (const side of [-1, 1]) {
      g.moveTo(w * (0.25 + i * 0.05), floor + side * h * (0.09 + i * 0.018))
      g.lineTo(w * (0.75 + i * 0.05), floor + side * h * (-0.09 + i * 0.018))
    }
    g.stroke()
  }
  const points: Pixel[] = chair
    ? [
        [0.13, 0.22],
        [0.87, 0.07],
      ]
    : [
        [0.102, 0.34],
        [0.5, 0.07],
        [0.898, 0.34],
      ]
  g.beginPath()
  if (chair) {
    for (const [x, y] of points) {
      g.moveTo(x * w, y * h)
      g.lineTo(0.5 * w, y * h)
    }
  } else {
    for (const [x, y] of points) g.lineTo(x * w, y * h)
  }
  for (const [x, y] of points) {
    g.moveTo(x * w, y * h)
    g.lineTo(x * w, floor)
  }
  g.strokeStyle = '#67fad592'
  g.setLineDash([3, 4])
  g.stroke()
  g.setLineDash([])
  g.beginPath()
  for (const [x, y] of points) {
    g.moveTo(x * w - 8, y * h)
    g.lineTo(x * w + 8, y * h)
    g.moveTo(x * w, y * h - 8)
    g.lineTo(x * w, y * h + 8)
  }
  g.strokeStyle = '#7dfbe2'
  g.stroke()
}

export function createExperience(slot: HTMLElement) {
  const chair = makeChair()
  const targets = Array.from(slot.parentElement!.querySelectorAll<HTMLElement>('[data-model]'))
  return (g: Context, time: number, pointerX: number, pointerY: number) => {
    const parent = slot.getBoundingClientRect()
    for (const target of targets) {
      const box = target.getBoundingClientRect()
      const isChair = target.dataset.model === 'chair'
      const w = isChair ? 310 : 420,
        h = isChair ? 252 : 226
      const scale = min(box.width / w, box.height / h)
      if (!scale) continue
      g.save()
      const left = box.left - parent.left + (box.width - w * scale) / 2
      const top = box.top - parent.top + (box.height - h * scale) / 2
      const { a, d } = g.getTransform()
      g.translate(Math.round(left * a) / a, Math.round(top * d) / d)
      g.scale(scale, scale)
      g.beginPath()
      g.rect(0, 0, w, h)
      g.clip()
      guides(g, w, h, isChair)
      const paint = pointPainter(g)
      const sweep = ((time * 0.19 + (isChair ? 0 : 0.48)) % 1) * 1.65 - 0.32
      g.fillStyle = '#7affdb'
      let index = 0
      function dot(x: number, y: number, light: number, seam = false) {
        index++
        const band = max(0, 1 - abs(y / h + (0.18 * x) / w - sweep) * 8)
        // A small fraction of the cloud lifts away and rejoins as the scan passes.
        if (band && !seam && index % 5 === 0) {
          const drift = band * band * (3 - 2 * band)
          x += drift * 19 * sin(index * 1.57 + time)
          y -= drift * (7 + 12 * cos(index * 2.65))
        }
        g.globalAlpha = min(1, light + band * band * 0.58)
        paint(x, y, (seam ? 1.55 : 1.14) + band * 0.4)
      }
      for (let i = 0; i < 140; i++) {
        const u = (i * 0.618034) % 1,
          v = (i * i * 0.0362 + time * 0.043) % 1
        g.globalAlpha = (0.36 + 0.32 * sin(i * 3 + time * 1.9)) * sin(PI * v)
        paint(w * (0.058 + 0.88 * u) + 5 * sin(i + time), h * (0.92 - 0.81 * v), i % 6 === 0 ? 2.2 : 1.2)
      }
      g.globalAlpha = 1
      g.lineJoin = 'round'
      if (isChair) {
        const yaw = 0.49 + 0.07 * sin(time * 0.73) + 0.32 * (pointerX - 0.53)
        const pitch = 0.225 + 0.09 * (pointerY - 0.54)
        const c = cos(yaw),
          s = sin(yaw),
          cp = cos(pitch),
          sp = sin(pitch)
        const project = ([x, y, z]: Point): Pixel => [
          155 + x * c - z * s,
          205 - y * cp + (x * s + z * c) * sp,
        ]
        const trace = (lines: Point[][], close = false) => {
          g.beginPath()
          for (const line of lines) {
            g.moveTo(...project(line[0]))
            for (let i = 1; i < line.length; i++) g.lineTo(...project(line[i]))
            if (close) g.closePath()
          }
        }
        for (const side of [-1, 1])
          for (const end of [-1, 1]) {
            g.globalAlpha = 1
            g.lineWidth = 1.25
            g.strokeStyle = '#79ffdcc9'
            for (const edge of [-1, 1]) {
              g.beginPath()
              g.moveTo(...project([side * 83 + edge * 1.45, 0, end * 68]))
              g.lineTo(...project([side * 70 + edge * 2.45, 52, end * 51]))
              g.stroke()
            }
            for (let j = 0; j <= 38; j++) {
              const t = j / 38
              for (const offset of [-1, 0, 1]) {
                dot(
                  ...project([side * (83 - t * 13) + offset * (1.45 + t), 52 * t, end * (68 - t * 17)]),
                  offset ? 0.86 : 0.38,
                  true,
                )
              }
            }
          }
        for (const { dots, outlines, mesh } of chair) {
          g.globalAlpha = 1
          trace(outlines, true)
          g.fillStyle = '#032522'
          g.fill()
          g.strokeStyle = '#2ff7b72b'
          g.lineWidth = 3.8
          g.stroke()
          g.strokeStyle = '#afffe4e6'
          g.lineWidth = 1.25
          g.stroke()
          trace(mesh)
          g.lineWidth = 0.88
          g.strokeStyle = '#56fbc787'
          g.stroke()
          g.fillStyle = '#88ffdc'
          for (const { p, light, seam } of dots) {
            const [x, y] = project(p)
            dot(x, y, light, seam)
          }
        }
      } else {
        const tilt = 0.33 + 0.08 * (pointerY - 0.54)
        const turn = time * 0.24 + (pointerX - 0.53) * 0.72
        for (const [x, base, r, height] of [
          [107, 170, 35, 62],
          [210, 160, 55, 98],
          [313, 174, 32, 54],
        ]) {
          const top = base - height
          g.globalAlpha = 1
          g.beginPath()
          g.ellipse(x, base, r, r * tilt, 0, 0, PI)
          g.ellipse(x, top, r, r * tilt, 0, PI, 2 * PI)
          const shell = g.createLinearGradient(x - r, 0, x + r, 0)
          shell.addColorStop(0, '#137464')
          shell.addColorStop(0.18, '#073a34')
          shell.addColorStop(0.68, '#021a1c')
          shell.addColorStop(1, '#106052')
          g.fillStyle = shell
          g.fill()
          g.beginPath()
          g.ellipse(x, top, r, r * tilt, 0, 0, 2 * PI)
          g.fillStyle = '#032826'
          g.fill()
          // Project the meridians continuously between particle columns.
          g.beginPath()
          for (let i = 0; i < 18; i++) {
            const angle = (2 * PI * i) / 18 - turn
            const dx = r * cos(angle)
            const dy = r * tilt * sin(angle)
            g.moveTo(x, top)
            g.lineTo(x + dx, top + dy)
            if (dy > 0) g.lineTo(x + dx, base + dy)
          }
          g.strokeStyle = '#6efdd857'
          g.lineWidth = 0.85
          g.stroke()
          g.beginPath()
          for (const side of [-1, 1]) {
            g.moveTo(x + side * r, top)
            g.lineTo(x + side * r, base)
          }
          for (let tier = 0; tier <= 4; tier++) {
            const y = base - (tier * height) / 4
            g.moveTo(x + r, y)
            g.ellipse(x, y, r, r * tilt, 0, 0, tier === 4 ? 2 * PI : PI)
          }
          g.moveTo(x + (r * 5) / 6, top)
          g.ellipse(x, top, (r * 5) / 6, (r * tilt * 5) / 6, 0, 0, 2 * PI)
          g.strokeStyle = '#47ffd12e'
          g.lineWidth = 4
          g.stroke()
          g.strokeStyle = '#b4ffeb'
          g.lineWidth = 1.25
          g.stroke()
          g.fillStyle = '#7affdb'
          // Four tiers of points, with a rotating lattice and a recessed cap.
          const count = r > 40 ? 84 : 56
          const steps = r > 40 ? 9 : 6
          for (let j = 0; j <= 4 * steps; j++) {
            const y = base - (j * height) / (4 * steps)
            const ring = j % steps === 0
            for (let i = 0; i < count; i++) {
              const angle = (PI * i) / count
              const vertical = cos(18 * (angle + turn)) * 0.5 + 0.5
              dot(
                x + r * cos(angle),
                y + r * tilt * sin(angle),
                ring ? 0.93 : 0.24 + 0.46 * vertical ** 4 + 0.19 * cos(angle) ** 4,
                ring || i === 0,
              )
            }
            dot(x - r, y, 0.9, true)
          }
          for (let j = 1; j <= 12; j++) {
            const radius = (j * r) / 12
            const rim = j === 12 || j === 10
            const segments = rim ? 2 * count : 12 * Math.ceil(radius / 5)
            for (let i = 0; i < segments; i++) {
              const angle = (2 * PI * i) / segments - turn
              dot(
                x + radius * cos(angle),
                top + radius * tilt * sin(angle),
                rim ? 0.97 : i % (segments / 12) === 0 ? 0.56 : 0.13,
                rim,
              )
            }
          }
        }
      }
      g.restore()
    }
  }
}
