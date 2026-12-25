import { elevation, pointPainter } from './SeismicTerrain'

const { sin, cos, exp, abs, min, max, PI } = Math
const stops = [
  { id: 'terrain', yaw: 0, pitch: 0.4, distance: 6, target: 0.15 },
  { id: 'seismic', yaw: 0.64, pitch: 0.44, distance: 6.4, target: 0.1 },
  { id: 'calroad', yaw: -0.16, pitch: 0.43, distance: 4.9, target: -0.24 },
  { id: 'traffic', yaw: 0.39, pitch: 1.22, distance: 7.35, target: 0 },
]

export function cameraAt(progress: number) {
  const index = min(2, Math.floor(progress))
  const k = min(1, max(0, (progress - index - 0.12) / 0.72))
  const mix = k * k * (3 - 2 * k)
  const blend = (key: 'yaw' | 'pitch' | 'distance' | 'target') =>
    stops[index][key] * (1 - mix) + stops[index + 1][key] * mix
  return {
    index,
    mix,
    yaw: blend('yaw'),
    pitch: blend('pitch'),
    distance: blend('distance'),
    target: blend('target'),
  }
}
export type Camera = ReturnType<typeof cameraAt>

// Reuse the same point spacing across towers so corners and windows remain
// distinct even when viewed through other buildings.
function towerGrid(weak: boolean) {
  const posts = weak ? 20 : 48
  const cells = weak ? 4 : 8
  const levels = weak ? 10 : 16
  const samples: { x: number; y: number; z: number; light: number }[] = []
  const grid = (i: number, count = cells) => 0.38 * (i / (count + 1) - 0.5)
  for (const side of [-0.19, 0.19]) {
    for (const end of [-0.19, 0.19]) {
      for (let i = 0; i < posts; i++) {
        samples.push({ x: side, y: i / (posts - 1), z: end, light: side < 0 && end < 0 ? 0.22 : 0.96 })
      }
    }
    for (const y of [0, 1]) {
      for (let i = 1; i <= 2 * cells; i++) {
        const offset = grid(i, 2 * cells)
        const light = y ? 1 : 0.47
        samples.push({ x: side, y, z: offset, light }, { x: offset, y, z: side, light })
      }
    }
  }
  for (let i = 1; i <= cells; i++) {
    const offset = grid(i)
    for (let j = 1; j <= cells; j++) {
      samples.push({ x: offset, y: 1, z: grid(j), light: 0.52 })
    }
    for (let j = 1; j <= levels; j++) {
      const y = j / (levels + 1)
      samples.push({ x: 0.19, y, z: offset, light: 0.38 }, { x: offset, y, z: 0.19, light: 0.66 })
    }
  }
  return samples
}

// Interpolate the same seeded cloud for WebGL and Canvas so context loss never changes chapters.
export function createCloud(weak: boolean) {
  let seed = 21
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const columns = weak ? 100 : 160
  const tower = towerGrid(weak)
  const count = 25 * tower.length
  const position = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const points = Array.from({ length: count }, (_, i) => {
    const u = (i % columns) / (columns - 1)
    const v = Math.floor(i / columns) / (count / columns - 1)
    const col = (i % 5) - 2
    const row = (Math.floor(i / 5) % 5) - 2
    const height =
      0.27 + 1.7 * exp(-0.12 * (col * col + row * row)) * (0.65 + 0.35 * sin(col * 8 + row * 45))
    const { x, y, z, light } = tower[Math.floor(i / 25)]
    const city = [col * 0.66 + x, y * height - 0.53, row * 0.66 + z]
    const side = i % 2 ? 1 : -1
    const lane = (randOffset(i) - 0.5) * 5
    const stripe = i % 11 === 0 && Math.floor(5 * lane) % 2 === 0
    const edge = i % 13 === 0
    const offset = side * (stripe ? 0 : edge ? 0.64 : rand() * 0.64)
    const cross = i % 4 < 2
    const road = [offset, 0, lane]
    const junction = cross ? [offset, 0, lane] : [lane, 0, offset]
    return {
      u,
      v,
      shapes: [[(u - 0.5) * 4.8, 0, (v - 0.5) * 3.7], city, road, junction],
      stripe,
      edge,
      light,
      jitter: rand(),
      side,
      cross,
    }
  })

  function update(camera: Camera, time: number) {
    const { index, mix } = camera
    const spread = sin(PI * mix) * 0.52
    const scan = 2.2 * sin(time * 1.1)
    const p = index + mix
    const phase = time % 8
    const perCar = weak ? 15 : 32
    const across = weak ? 3 : 4
    for (let i = 0; i < count; i++) {
      const { u, v, shapes, stripe, edge, jitter, side, cross, light } = points[i]
      if (index === 0) shapes[0][1] = elevation(u, v, time, 0.54, 0.51) * 3 - 0.25
      const src = shapes[index],
        dst = shapes[index + 1]
      let x = src[0] * (1 - mix) + dst[0] * mix + spread * sin(25 * jitter)
      let y = src[1] * (1 - mix) + dst[1] * mix + spread * (jitter - 0.5) * 3
      let z = src[2] * (1 - mix) + dst[2] * mix + spread * cos(24 * jitter)
      let intensity = 0.23 + 0.66 * jitter,
        radius = 1.44
      let red = 0.39,
        green = 0.96,
        blue = 0.79
      if (p > 0.78 && p < 1.25) {
        const wave = sin(9 * Math.hypot(x, z) - time * 3)
        const crest = max(0, wave) ** 8
        intensity = light * (0.76 + 0.24 * jitter) + 0.27 * crest
        radius = 1.3 + light * 0.43 + 0.23 * crest
        red += 0.55 * crest
        y += 0.028 * wave
      }
      if (p > 1.8 && p < 2.2) {
        const crack = abs(x - 0.3 - 0.05 * sin(z * 35) - 0.12 * cos(z * 5)) < 0.035 && z < -0.2
        const pothole = (x + 0.3) ** 2 + (z - 0.48) ** 2 < 0.036
        const water = ((x - 0.22) * 1.8) ** 2 + (z - 1.22) ** 2 < 0.14
        if (crack || pothole || water) {
          y -= water ? 0 : 0.08
          red = water ? 0.21 : 1
          green = water ? 0.76 : 0.56
          blue = water ? 1 : 0.25
          radius = 2.5
        }
        if (abs(z - scan) < 0.055) {
          red = 1
          green = 0.66
          blue = 0.32
          intensity = 1
          radius = 3.3
        }
      }
      const inJunction = p > 2.84 && abs(x) < 0.66 && abs(z) < 0.66
      if (inJunction) intensity *= 0.52
      if (p > 1.78 && (stripe || edge) && !inJunction) {
        red = 0.9
        blue = 0.94
        intensity = 0.97
      }
      if (p > 2.84) {
        // Two alternating phases. Cars queue at a red light, then resume together.
        const go = cross === (phase < 4)
        if (i >= 5 && i < 5 + 20 * perCar) {
          const sample = Math.floor((i - 5) / 4)
          const length = Math.floor((sample % perCar) / across) / (perCar / across - 1)
          const laneTime = cross ? min(4, phase) : max(0, phase - 4)
          const head = ((laneTime * 1.25 + Math.floor(sample / perCar) * 0.32 + 0.25) % 5) - 2.5
          const offset = side * (0.3 + ((sample % across) / (across - 1) - 0.5) * 0.11)
          const along = side * (head + length * 0.19)
          x = cross ? offset : along
          z = cross ? along : -offset
          y = 0.035
          intensity = length === 1 ? 1 : 0.84
          radius = length === 1 ? 3.4 : 2.65
          red = length === 1 ? 1 : 0.54
          blue = 1
        } else if (i === 1 || i === 2 || i === 3 || i === 4) {
          x = side * (cross ? 0.74 : 0.87)
          z = side * (cross ? -0.87 : 0.74)
          y = 0.13
          intensity = 1
          radius = 10
          red = go ? 0.05 : 1
          green = go ? 1 : 0.12
          blue = go ? 0.4 : 0.16
        }
      }
      const n = i * 3
      position[n] = x
      position[n + 1] = y
      position[n + 2] = z
      color[n] = red * intensity
      color[n + 1] = green * intensity
      color[n + 2] = blue * intensity
      size[i] = radius
    }
  }
  return { count, position, color, size, update }
}

const randOffset = (i: number) => (i * 0.618034) % 1
export type Cloud = ReturnType<typeof createCloud>

export function drawCloud(g: CanvasRenderingContext2D, cloud: Cloud, view: Camera, w: number, h: number) {
  const { yaw, pitch, distance, target } = view
  const C = cos(yaw),
    S = sin(yaw),
    A = cos(pitch),
    B = sin(pitch)
  const { position, size, color } = cloud
  const point = pointPainter(g)
  for (let i = 0; i < cloud.count; i++) {
    const n = i * 3
    const x = position[n],
      y = position[n + 1] - target,
      z = position[n + 2]
    const depth = S * x + C * z
    const zoom = 1 / (distance - depth * A - y * B)
    const scale = Math.min(w, h) * 1.19 * zoom
    const sx = 0.5 * w + (C * x - S * z) * scale
    const sy = 0.5 * h + (depth * B - y * A) * scale
    const diameter = min(9, max(1.25, size[i] * Math.sqrt(6 * zoom)))
    g.fillStyle =
      'rgb(' +
      Math.round(color[n] * 255) +
      ',' +
      Math.round(color[n + 1] * 255) +
      ',' +
      Math.round(color[n + 2] * 255) +
      ')'
    point(sx, sy, diameter)
  }
}
