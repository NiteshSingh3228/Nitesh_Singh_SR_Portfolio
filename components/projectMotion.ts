import type { Camera } from './renderFlight'

const { abs, sin, cos, min, max, exp, sqrt } = Math

// Match the perspective camera in webgl.ts. All pointer distances are CSS
// pixels, independent of the canvas backing resolution.
export function projection(view: Camera, w: number, h: number) {
  const { yaw, pitch, distance, target } = view
  const right = cos(yaw),
    forward = sin(yaw),
    up = cos(pitch),
    tilt = sin(pitch)
  const focal = 1.19 * min(w, h)
  return { right, forward, up, tilt, focal, distance, target }
}

// The towers can shed a few bright grains. The much narrower road needs
// motion along its length. On the junction the dust follows each lane.
const response = [
  { reach: 0.051, travel: 0.31, spring: 11 },
  { reach: 0.058, travel: 0.25, spring: 12.5 },
  { reach: 0.065, travel: 0.22, spring: 14 },
  { reach: 0.043, travel: 0.19, spring: 15.5 },
]

export function createProjectMotion(position: Float32Array, mobility: Float32Array) {
  const count = position.length / 3
  const projected = new Float32Array(position.length)
  const velocity = new Float32Array(position.length)
  const offset = new Float32Array(position.length)
  // xyz is a camera-space offset, w is a short-lived highlight.
  const drift = new Float32Array(count * 4)
  const moving = new Uint32Array(count)
  const limits = new Float32Array(count)
  const awake = new Uint8Array(count)
  let live = 0,
    last = -1
  let cells = new Uint16Array(0)
  let x0 = 0,
    y0 = 0,
    x1 = 0,
    y1 = 0,
    stamp = -1,
    started = 0,
    pending = false
  function leave() {
    stamp = -1
    pending = false
  }
  function move(x: number, y: number, now: number) {
    if (!pending) {
      x0 = x1
      y0 = y1
      started = stamp
    }
    x1 = x
    y1 = y
    pending = stamp >= 0 && now - stamp < 180
    stamp = now
  }

  // Measure the animated material itself, excluding the surrounding interface.
  // Do this only on input. The density bins keep sparse edges coherent.
  function apply(
    view: Camera,
    w: number,
    h: number,
    time: number,
    reach: number,
    travel: number,
    spring: number,
  ) {
    const dx = x1 - x0,
      dy = y0 - y1
    const length = Math.hypot(dx, dy)
    if (length < 0.05 || !w || !h) return
    const ux = dx / length,
      uy = dy / length
    const speed = min(1, length / max(4, stamp - started) / 1.15)
    const { right, forward, up, tilt, focal, distance, target } = projection(view, w, h)
    let left = w,
      top = h,
      bottom = 0,
      end = 0
    const cell = max(8, min(w, h) / 48)
    const columns = Math.ceil(w / cell) + 1
    const capacity = columns * (Math.ceil(h / cell) + 1)
    if (cells.length < capacity) cells = new Uint16Array(capacity)
    else cells.fill(0, 0, capacity)
    for (let n = 0; n < position.length; n += 3) {
      const x = position[n],
        y = position[n + 1] - target,
        z = position[n + 2]
      const depth = forward * x + right * z
      const scale = focal / (distance - depth * up - y * tilt)
      const px = w * 0.5 + (right * x - forward * z) * scale
      const py = h * 0.5 + (depth * tilt - y * up) * scale
      projected[n] = px
      projected[n + 1] = py
      projected[n + 2] = scale
      left = min(left, px)
      end = max(end, px)
      top = min(top, py)
      bottom = max(bottom, py)
      if (px >= 0 && py >= 0 && px <= w && py <= h)
        cells[Math.floor(py / cell) * columns + Math.floor(px / cell)]++
    }
    const shorter = min(min(w, end) - max(0, left), min(h, bottom) - max(0, top))
    const radius = shorter * reach * (0.8 + 0.24 * speed)
    if (radius <= 0) return
    const margin = radius * 1.24
    const minX = min(x0, x1) - margin,
      maxX = max(x0, x1) + margin
    const minY = min(y0, y1) - margin,
      maxY = max(y0, y1) + margin
    const phase = view.index + view.mix
    const road = max(0, 1 - abs(phase - 2)),
      traffic = max(0, phase - 2),
      city = max(0, 1 - abs(phase - 1))
    const strength = (0.32 + speed * 1.25) * min(1, length / radius) * (1 - 0.65 * sin(view.mix * Math.PI))
    for (let i = 0; i < count; i++) {
      const n = i * 3
      const px = projected[n],
        py = projected[n + 1]
      if (
        px < minX ||
        px > maxX ||
        py < minY ||
        py > maxY ||
        px < 0 ||
        py < 0 ||
        px > w ||
        py > h ||
        mobility[i] === 0
      )
        continue
      const x = px - x0,
        y = y0 - py
      const along = max(0, min(length, x * ux + y * uy))
      const d2 = (x - along * ux) ** 2 + (y - along * uy) ** 2
      const seed = (i * 0.754877666) % 1
      const reach2 = (radius * (0.78 + 0.44 * seed)) ** 2
      if (d2 >= reach2) continue
      const density = cells[Math.floor(py / cell) * columns + Math.floor(px / cell)]
      const flex = 0.42 + 0.58 * min(1, sqrt(density / 13))
      const falloff = (1 - d2 / reach2) ** 2
      const scale = projected[n + 2]
      limits[i] = (1.55 * flex * travel * radius) / scale
      const kick = ((strength * falloff * travel * radius) / scale) * spring * flex * (0.45 + seed)
      // Tangential wake with independent eddies. There is no outward
      // radial push, so repeated circles cannot pack grains into a ring.
      const twist = sin(i * 27.1 + time * 3.6)
      const flow = 0.94 + 0.48 * cos(i * 7.3)
      const cross = twist * 0.84
      const vx = flow * ux - cross * uy,
        vy = flow * uy + cross * ux
      const vertical = i % 4 < 2
      velocity[n] += kick * (vx * (1 - 0.44 * road - 0.41 * traffic * Number(vertical)) + 0.21 * twist)
      velocity[n + 1] +=
        kick * (vy * (1 - 0.41 * traffic * Number(!vertical)) + 0.43 * city * seed + road * 0.24 * twist)
      velocity[n + 2] += kick * (0.68 + 0.29 * city) * cos(i * 1.37 + time * 4.1)
      if (!awake[i]) {
        awake[i] = 1
        moving[live++] = i
      }
    }
  }

  function step(view: Camera, time: number, w: number, h: number) {
    const dt = last < 0 ? 1 / 60 : time - last
    last = time
    if (dt <= 0 || (!live && !pending)) return false
    const { index, mix } = view
    const a = response[index],
      b = response[index + 1]
    const spring = a.spring + (b.spring - a.spring) * mix
    const reach = a.reach + (b.reach - a.reach) * mix
    const travel = a.travel + (b.travel - a.travel) * mix
    // Sample turbulence at the input time, independent of how long the
    // browser takes to deliver the next animation frame.
    if (pending) apply(view, w, h, stamp * 0.001, reach, travel, spring)
    pending = false
    // Closed-form underdamped springs keep the tail consistent at different
    // refresh rates. Only grains touched by a stroke need integration.
    const weight = 1 - 0.75 * sin(mix * Math.PI)
    for (let j = live - 1; j >= 0; j--) {
      const i = moving[j],
        n = 3 * i,
        k = 4 * i
      const rate = spring * (0.83 + 0.36 * ((i * 0.56984) % 1))
      const drag = 0.68 * rate,
        omega = sqrt(rate * rate - drag * drag)
      const decay = exp(-drag * dt)
      const c = decay * cos(omega * dt),
        s = (decay * sin(omega * dt)) / omega
      let energy = 0
      for (let axis = n; axis < n + 3; axis++) {
        const x = offset[axis],
          v = velocity[axis]
        offset[axis] = (c + drag * s) * x + s * v
        velocity[axis] = (c - drag * s) * v - rate * rate * s * x
        energy += offset[axis] ** 2 + (velocity[axis] / rate) ** 2
      }
      if (energy < 1e-9) {
        offset.fill(0, n, n + 3)
        velocity.fill(0, n, n + 3)
        drift.fill(0, k, k + 4)
        awake[i] = 0
        moving[j] = moving[--live]
        continue
      }
      // A continuous limiter bounds even a repeatedly brushed point.
      const limit = limits[i]
      const gain = (mobility[i] * weight) / sqrt(1 + energy / (limit * limit))
      drift[k] = offset[n] * gain
      drift[k + 1] = offset[n + 1] * gain
      drift[k + 2] = offset[n + 2] * gain
      drift[k + 3] = min(1, sqrt(energy) * gain * 44)
    }
    return true
  }
  return { move, leave, step, drift }
}
