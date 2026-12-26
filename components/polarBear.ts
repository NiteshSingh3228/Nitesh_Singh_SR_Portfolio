import * as THREE from 'three'

const { sqrt, sin, cos, PI, abs, exp } = Math

type Vec = [number, number, number]
const snow = 0,
  charcoal = 1,
  velvet = 2,
  shine = 3,
  nose = 4

// Fibonacci sampling keeps a thin coat of snow even at grazing angles. Every
// grain has a rest position, an outward normal and an independent flight path.
export function polarBear(small: boolean) {
  const coats: (() => void)[] = []
  let count = 0,
    index = 0
  let xyz: Float32Array, normals: Float32Array, details: Float32Array, paths: Float32Array
  let seed = 110
  const rand = () => (seed = (16807 * seed) % 2147483647) / 2147483647
  const spacing = small ? 0.023 : 0.015
  let buildingHead = false
  const normal = new THREE.Vector3(),
    point = new THREE.Vector3()
  function coat(
    origin: Vec,
    radii: Vec,
    rotation: Vec = [0, 0, 0],
    kind = snow,
    shape?: (v: THREE.Vector3) => void,
  ) {
    const [rx, ry, rz] = radii
    const dark = kind === charcoal || kind === nose
    const step = kind === snow ? spacing : spacing * 0.62
    const n = Math.ceil((4 * PI * (rx * ry + ry * rz + rz * rx)) / (3 * step * step))
    const head = buildingHead
    count += n
    coats.push(() => {
      const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation))
      for (let i = 0; i < n; i++) {
        const y = ((i + 0.5) * 2) / n - 1
        const radius = sqrt(1 - y * y),
          a = i * 2.39996323
        point.set(radius * cos(a), y, radius * sin(a))
        normal
          .set(point.x / rx, point.y / ry, point.z / rz)
          .normalize()
          .applyQuaternion(spin)
        shape?.(point)
        point.set(point.x * rx, point.y * ry, point.z * rz).applyQuaternion(spin)
        point.x += origin[0]
        point.y += origin[1]
        point.z += origin[2]
        const { x, y: height, z } = point
        let light = 1
        if (kind === snow) {
          if (head) {
            // Eye sockets, the roots of the ears and the underside of the muzzle.
            light -= 0.23 * exp(-(((abs(x) - 0.57) ** 2 + (height - 1.49) ** 2) * 16 + (z - 1.2) ** 2 * 6))
            light -= 0.26 * exp(-(x * x * 2.5 + (height - 0.88) ** 2 * 16 + (z - 1.22) ** 2 * 9))
            light -= 0.22 * exp(-((abs(x) - 1.05) ** 2 + (height - 2.2) ** 2 + z * z) * 7)
          } else {
            light -= 0.32 * exp(-((height - 0.25) ** 2 * 4 + x * x * 0.48 + z * z * 0.42))
            light -=
              0.25 * exp(-((abs(x) - 1.02) ** 2 * 9 + (height + 0.92) ** 2 * 1.9 + (z - 0.86) ** 2 * 8))
            light -= 0.21 * exp(-((abs(x) - 0.8) ** 2 * 3 + (height + 1.83) ** 2 * 6 + (z - 0.83) ** 2 * 8))
          }
        }
        // Low frequency tufts plus a little granular surface relief.
        const fur =
          kind === snow
            ? 0.012 * sin(x * 11 + z * 8) * cos(height * 14 - x * 3) + 0.007 * sin(z * 27 + height * 24)
            : 0
        point.addScaledVector(normal, fur + (rand() - 0.46) * step * (dark ? 0.25 : 0.92))
        // Keep one immutable index per grain across both dust buffers and the render pass.
        const k = index++
        point.toArray(xyz, 3 * k)
        normal.toArray(normals, 3 * k)
        details[k * 4] = kind
        details[k * 4 + 1] = light
        details[k * 4 + 2] = (0.99 + rand() * 0.48) * step
        details[k * 4 + 3] = Number(head)
        const angle = rand() * PI * 2
        const speed = 0.18 + rand() ** 1.5
        paths[4 * k] = cos(angle) * speed
        paths[4 * k + 1] = sin(angle) * speed
        paths[4 * k + 2] = rand() * 2 - 1
        paths[4 * k + 3] = rand()
      }
    })
  }
  // Seated cub. The forelegs curve in toward the chest and the soles tilt forward.
  coat([0, -0.9, -0.18], [1.42, 1.61, 1.21], [0.12, 0, 0], snow, (p) => {
    p.x *= 1 - 0.19 * p.y
    p.z *= 1 - 0.14 * p.y
  })
  coat([0, -1.68, -1.26], [0.32, 0.31, 0.32])
  for (const side of [-1, 1]) {
    coat([side * 1.05, -1.66, -0.05], [0.68, 0.77, 1.02], [0.25, side * 0.22, 0])
    coat([side * 1.16, -0.57, 0.56], [0.44, 1.04, 0.53], [-0.59, side * -0.28, side * 0.26], snow, (p) => {
      p.x *= 1 - 0.08 * p.y
      p.z += 0.1 * (1 - p.y * p.y)
    })
    const foot: Vec = [side * 1.03, -1.83, 1.01]
    const angle: Vec = [-0.22, side * 0.19, -side * 0.25]
    const frame = new THREE.Quaternion().setFromEuler(new THREE.Euler(...angle))
    function sole(x: number, y: number, z: number): Vec {
      const p = new THREE.Vector3(x, y, z).applyQuaternion(frame)
      return [foot[0] + p.x, foot[1] + p.y, foot[2] + p.z]
    }
    coat(foot, [0.57, 0.67, 0.49], angle)
    coat(sole(0, -0.115, 0.462), [0.274, 0.21, 0.07], angle, velvet, (p) => {
      p.y -= 0.11 * cos(4 * p.x)
    })
    for (let i = -2; i <= 2; i++) {
      const t = i * 0.47
      coat(
        sole(0.365 * sin(t), 0.38 * cos(t) - 0.041, 0.415),
        [0.067, 0.091, 0.049],
        [angle[0], angle[1], angle[2] - t * 0.66],
        velvet,
      )
    }
  }
  buildingHead = true
  coat([0, 1.39, 0.025], [1.46, 1.22, 1.25], [0, 0, 0], snow, (p) => {
    p.x *= 1 - 0.09 * p.y
    p.z *= 1 - 0.075 * p.y
  })
  for (const side of [-1, 1]) {
    coat([side * 1.02, 2.29, 0.04], [0.4, 0.43, 0.29], [0, side * 0.33, -side * 0.53])
    coat([side * 1.06, 2.33, 0.231], [0.233, 0.243, 0.101], [0, side * 0.37, -side * 0.55], velvet)
    coat([side * 0.57, 1.49, 1.17], [0.111, 0.123, 0.09], [0, side * 0.39, 0], charcoal)
    coat([side * 0.57 + 0.018, 1.534, 1.25], [0.032, 0.029, 0.021], undefined, shine)
  }
  // The bridge extends past the cheeks and narrows toward the nose.
  coat([0, 1.148, 1.18], [0.675, 0.467, 0.68], [0.035, 0, 0], snow, (p) => {
    p.x *= 1 - 0.2 * p.z - 0.08 * p.y
  })
  coat([0, 1.276, 1.801], [0.25, 0.157, 0.142], [-0.21, 0, 0], nose, (p) => {
    p.x *= 1 + 0.28 * p.y
    p.y += 0.09 * p.x * p.x
  })
  coat([0, 1.077, 1.851], [0.017, 0.101, 0.023], [0.035, 0, 0], charcoal)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const t = i / 21,
        x = t * 0.325,
        y = 0.998 + 0.085 * t * t - 0.032 * sin(PI * t)
      const z = 1.18 + 0.68 * sqrt(1 - (x / 0.573) ** 2 - ((y - 1.126) / 0.467) ** 2)
      coat([side * x, y, z], [0.022, 0.019, 0.022], undefined, charcoal)
    }
  }
  xyz = new Float32Array(count * 3)
  normals = new Float32Array(count * 3)
  details = new Float32Array(count * 4)
  paths = new Float32Array(count * 4)
  for (const sample of coats) sample()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(xyz, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geometry.setAttribute('details', new THREE.BufferAttribute(details, 4))
  geometry.setAttribute('flight', new THREE.BufferAttribute(paths, 4))
  return geometry
}

// The portfolio's own inline SVGs double as masks. Cache only the occupied
// pixels. Each activation reuses the same buffer as a volume with shallow depth.
export function createIconVolume(geometry: THREE.BufferGeometry) {
  const cache = new WeakMap<SVGSVGElement, number[]>()
  const size = 240
  const count = geometry.getAttribute('position').count
  const points = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
  geometry.setAttribute('icon', points)
  function sample(svg: SVGSVGElement) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const g = canvas.getContext('2d')!
    g.scale(size / 24, size / 24)
    g.lineWidth = 2
    for (const el of svg.children) {
      const path = new Path2D(el.getAttribute('d') || '')
      if (el instanceof SVGRectElement) {
        g.roundRect(
          el.x.baseVal.value,
          el.y.baseVal.value,
          el.width.baseVal.value,
          el.height.baseVal.value,
          el.rx.baseVal.value,
        )
        g.stroke()
        g.beginPath()
      } else {
        if (el instanceof SVGCircleElement)
          path.arc(el.cx.baseVal.value, el.cy.baseVal.value, el.r.baseVal.value, 0, Math.PI * 2)
        if (getComputedStyle(el).fill === 'none') g.stroke(path)
        else g.fill(path, 'evenodd')
      }
    }
    const data = g.getImageData(0, 0, size, size).data
    const hits: number[] = []
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 127) hits.push(i / 4)
    cache.set(svg, hits)
    return hits
  }
  return (svg: SVGSVGElement) => {
    const profile = cache.get(svg) ?? sample(svg)
    if (!profile.length) return
    for (let i = 0; i < count; i++) {
      const p = profile[Math.floor(((i * 0.61803398875) % 1) * profile.length)]
      points.setXYZ(
        i,
        ((p % size) - size / 2) * 0.0205,
        (size / 2 - Math.floor(p / size)) * 0.0205,
        (((i * 0.754877666) % 1) - 0.5) * 0.6,
      )
    }
    points.needsUpdate = true
  }
}
