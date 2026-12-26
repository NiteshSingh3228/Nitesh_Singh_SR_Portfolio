import { createProjectMotion, projection } from './projectMotion'
import { elevation, pointPainter } from './SeismicTerrain'

const { sin, cos, exp, abs, min, max, PI } = Math
function smooth(a: number, b: number, n: number) {
  const t = max(0, min(1, (n - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const stops = [
  { id: 'terrain', yaw: 0, pitch: 0.4, distance: 6, target: 0.15 },
  { id: 'seismic', yaw: 0.64, pitch: 0.44, distance: 6.45, target: 0.13 },
  { id: 'calroad', yaw: -0.16, pitch: 0.56, distance: 6.52, target: -0.28 },
  { id: 'traffic', yaw: 0.39, pitch: 1.22, distance: 7.95, target: 0 },
]

export function cameraAt(progress: number) {
  const index = min(2, Math.floor(progress))
  const k = min(1, max(0, (progress - index - 0.12) / 0.72))
  const mix = k * k * (3 - 2 * k)
  const arc = sin(PI * mix)
  const blend = (key: 'yaw' | 'pitch' | 'distance' | 'target') =>
    stops[index][key] * (1 - mix) + stops[index + 1][key] * mix
  return {
    index,
    mix,
    yaw: blend('yaw') + arc * 0.17,
    pitch: blend('pitch'),
    distance: blend('distance') - arc * 0.7,
    target: blend('target'),
  }
}
export type Camera = ReturnType<typeof cameraAt>

// Reuse the same point spacing across towers so corners and windows remain
// distinct even when viewed through other buildings.
function towerGrid(weak: boolean, levels: number) {
  const posts = weak ? 32 : 56
  const cells = weak ? 10 : 20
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
      samples.push({ x: offset, y: 1, z: grid(j), light: 0.92 })
    }
    for (let j = 1; j <= levels; j++) {
      const y = j / (levels + 1)
      samples.push({ x: 0.19, y, z: offset, light: 0.48 }, { x: offset, y, z: 0.19, light: 0.79 })
    }
  }
  return samples
}

// Interpolate the same seeded cloud for WebGL and Canvas so context loss never changes chapters.
export function towerHeight(col: number, row: number) {
  return 0.27 + 1.7 * exp(-0.12 * (col * col + row * row)) * (0.65 + 0.35 * sin(col * 8 + row * 45))
}

export function createCloud(weak: boolean) {
  let seed = 21
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const columns = weak ? 100 : 200
  const levels = weak ? 20 : 38
  const tower = towerGrid(weak, levels)
  const count = 25 * tower.length
  const position = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const mobility = new Float32Array(count)
  const motion = createProjectMotion(position, mobility)
  const points = Array.from({ length: count }, (_, i) => {
    const u = (i % columns) / (columns - 1)
    const v = Math.floor(i / columns) / (Math.ceil(count / columns) - 1)
    const col = (i % 5) - 2
    const row = (Math.floor(i / 5) % 5) - 2
    const height = towerHeight(col, row)
    const { x, y, z, light } = tower[Math.floor(i / 25)]
    // Stagger façade samples within each floor so distant windows don't
    // collapse into horizontal stripes. Leave the roof and corner posts fixed.
    const frame = (abs(x) === 0.19 && abs(z) === 0.19) || y === 0 || y === 1
    const stagger = frame ? 0 : (randOffset(i * 73) - 0.5) * 0.94 / (levels + 1)
    const city = [col * 0.66 + x, (y + stagger) * height - 0.53, row * 0.66 + z]
    const side = i % 2 ? 1 : -1
    const lane = (randOffset(i) - 0.5) * 5
    const stripe = i % 11 === 0 && Math.floor(5 * lane) % 2 === 0
    const edge = i % 13 === 0
    const offset = side * (stripe ? 0 : edge ? 0.64 : rand() * 0.64)
    const cross = i % 4 < 2
    const road = [offset, 0, lane]
    // Classify in road coordinates once. Morphing grains crossing a defect
    // should never acquire its colour, even during rapid reverse scrolling.
    const crack = abs(offset - 0.3 - 0.05 * sin(lane * 35) - 0.12 * cos(lane * 5)) < 0.035 && lane < -0.2
    const pothole = (offset + 0.3) ** 2 + (lane - 0.48) ** 2 < 0.036
    const water = ((offset - 0.22) * 1.8) ** 2 + (lane - 1.22) ** 2 < 0.14
    const junction = cross ? [offset, 0, lane] : [lane, 0, offset]
    return {
      u,
      v,
      shapes: [[(u - 0.5) * 4.8, 0, (v - 0.5) * 3.7], city, road, junction],
      frame,
      wavePhase: 9 * Math.hypot(city[0], city[2]),
      damage: crack || pothole || water,
      water,
      intersection: abs(lane) < 0.66,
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
    const spread = mix === 1 ? 0 : sin(PI * mix) * 0.52
    const scan = 2.2 * sin(time * 1.1)
    const p = index + mix
    const quake = 1 - smooth(0.04, 0.36, abs(p - 1))
    const inspection = 1 - smooth(0.06, 0.31, abs(p - 2))
    const paint = smooth(1.64, 1.94, p)
    const traffic = smooth(2.62, 2.98, p)
    const phase = time % 8
    const perCar = weak ? 15 : 32
    const across = weak ? 3 : 4
    for (let i = 0; i < count; i++) {
      const {
        u,
        v,
        shapes,
        frame,
        stripe,
        edge,
        jitter,
        side,
        cross,
        light,
        damage,
        water,
        intersection,
        wavePhase,
      } = points[i]
      if (index === 0) shapes[0][1] = elevation(u, v, time, 0.54, 0.51) * 3 - 0.25
      const src = shapes[index],
        dst = shapes[index + 1]
      // Offset the arrival time within each band and let the grains follow
      // curved paths around the camera, continuous at both chapter ends.
      const f = mix + spread * 0.43 * (jitter - 0.5)
      const angle = jitter * 6.283 + src[2] + f * 3.1
      let x = src[0] * (1 - f) + dst[0] * f
      let y = src[1] * (1 - f) + dst[1] * f
      let z = src[2] * (1 - f) + dst[2] * f
      if (spread) {
        const arc = sin(angle)
        x += spread * arc * 1.48
        y += spread * (jitter * 2.6 - 0.72 + 0.48 * arc)
        z += spread * cos(angle) * 1.6
      }
      let intensity = 0.38 + 0.59 * jitter,
        radius = 1.44
      let red = 0.48,
        green = 0.81,
        blue = 1
      // Keep structural outlines registered with the solid casings.
      let freedom = 1 - (frame ? 0.78 * quake : 0)
      if (quake > 0) {
        const wave = sin(wavePhase - time * 3)
        const crest = max(0, wave) ** 8
        intensity += (light * (0.70 + 0.36 * jitter) + 0.27 * crest - intensity) * quake
        radius += (1.3 + light * 0.43 + 0.23 * crest - radius) * quake
        red += 0.55 * crest * quake
        y += 0.028 * wave * quake
      }
      if (inspection > 0) {
        if (damage) {
          y -= water ? 0 : 0.08 * inspection
          red += ((water ? 0.21 : 1) - red) * inspection
          green += ((water ? 0.76 : 0.56) - green) * inspection
          blue += ((water ? 1 : 0.25) - blue) * inspection
          radius += (2.5 - radius) * inspection
          freedom *= 1 - 0.84 * inspection
        }
        const detection = inspection * (1 - smooth(0.032, 0.077, abs(shapes[2][2] - scan)))
        red += (1 - red) * detection
        green += (0.66 - green) * detection
        blue += (0.32 - blue) * detection
        intensity += (1 - intensity) * detection
        radius += (3.3 - radius) * detection
        freedom *= 1 - 0.93 * detection
      }
      const junction = intersection ? traffic : 0
      // Keep asphalt darker than the moving vehicles, with a lighter shoulder.
      intensity *= 1 - traffic * (0.22 + 0.14 * Number(intersection))
      if (stripe || edge) {
        const line = paint * (1 - junction)
        red += (0.9 - red) * line
        blue += (0.94 - blue) * line
        intensity += (0.97 - intensity) * line
        freedom *= 1 - 0.91 * line
      }
      if (traffic > 0 && i > 0 && i < 5 + 20 * perCar) {
        // Vehicles and lights keep their exact trajectories during a sweep.
        freedom *= 1 - traffic
        const go = cross === phase < 4
        if (i >= 5) {
          const sample = Math.floor((i - 5) / 4)
          const length = Math.floor((sample % perCar) / across) / (perCar / across - 1)
          const laneTime = cross ? min(4, phase) : max(0, phase - 4)
          const head = ((laneTime * 1.25 + Math.floor(sample / perCar) * 0.32 + 0.25) % 5) - 2.5
          const offset = side * (0.3 + ((sample % across) / (across - 1) - 0.5) * 0.11)
          const along = side * (head + length * 0.19)
          x += ((cross ? offset : along) - x) * traffic
          z += ((cross ? along : -offset) - z) * traffic
          y += (0.035 - y) * traffic
          // Cars leave and re-enter the ends of the model under a soft mask.
          const visibility = 1 - smooth(2.3, 2.5, abs(head))
          intensity += ((length === 1 ? 1 : 0.84) * visibility - intensity) * traffic
          radius += ((length === 1 ? 3.4 : 2.65) - radius) * traffic
          red += ((length === 1 ? 1 : 0.65) - red) * traffic
          green += (0.98 - green) * traffic
          blue += (1 - blue) * traffic
        } else {
          x += (side * (cross ? 0.74 : 0.87) - x) * traffic
          z += (side * (cross ? -0.87 : 0.74) - z) * traffic
          y += (0.13 - y) * traffic
          intensity += (1 - intensity) * traffic
          radius += (10 - radius) * traffic
          red += ((go ? 0.05 : 1) - red) * traffic
          green += ((go ? 1 : 0.12) - green) * traffic
          blue += ((go ? 0.4 : 0.16) - blue) * traffic
        }
      }
      mobility[i] = freedom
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
  return { count, position, color, size, update, motion }
}

const randOffset = (i: number) => (i * 0.618034) % 1
export type Cloud = ReturnType<typeof createCloud>

export function drawCloud(g: CanvasRenderingContext2D, cloud: Cloud, view: Camera, w: number, h: number) {
  const { right: C, forward: S, up: A, tilt: B, distance, target, focal } = projection(view, w, h)
  const { drift } = cloud.motion
  const { position, size, color } = cloud
  const point = pointPainter(g)
  for (let i = 0; i < cloud.count; i++) {
    const n = i * 3
    const x = position[n],
      y = position[n + 1] - target,
      z = position[n + 2]
    const depth = S * x + C * z
    const zoom = 1 / (distance - depth * A - y * B - drift[4 * i + 2])
    const scale = focal * zoom
    const sx = 0.5 * w + (C * x - S * z + drift[4 * i]) * scale
    const sy = 0.5 * h + (depth * B - y * A - drift[4 * i + 1]) * scale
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
