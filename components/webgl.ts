import * as THREE from 'three'
import type { Camera, Cloud } from './renderFlight'
import { createJourney } from './journey'
import { createTowerCores } from './towerCores'
import { createArctic, type SculptureFrame } from './arctic'

export function createView(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  cloud: Cloud,
  small: boolean,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  const journey = createJourney(small)
  const target = new THREE.Matrix4()
  renderer.autoClear = false
  let arctic: ReturnType<typeof createArctic> | undefined
  function resize(w: number, h: number) {
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
  }
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40)
  const scene = new THREE.Scene()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(cloud.position, 3).setUsage(THREE.DynamicDrawUsage),
  )
  geometry.setAttribute('tint', new THREE.BufferAttribute(cloud.color, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('radius', new THREE.BufferAttribute(cloud.size, 1).setUsage(THREE.DynamicDrawUsage))
  const drift = new THREE.BufferAttribute(cloud.motion.drift, 4).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('drift', drift)
  const material = new THREE.ShaderMaterial({
    uniforms: {
      dpr: { value: 1 },
      spread: { value: 0 },
      reveal: { value: 1 },
    },
    transparent: true,
    depthWrite: true,
    vertexShader: `
      attribute vec3 tint;
      attribute float radius;
      attribute vec4 drift;
      uniform float dpr,spread;
      varying vec3 light;
      varying float diameter;
      varying float spriteSize;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        eye.xyz+=drift.xyz;
        gl_Position = projectionMatrix * eye;
        float influence=drift.w;
        diameter = clamp(radius * sqrt(6. / -eye.z)*.87, .96, 6.) * dpr;
        diameter*=1.-.35*spread;
        diameter+=influence*dpr*.24;
        spriteSize = ceil(diameter*(1.+.94*influence+.52*spread) + 1.);
        gl_PointSize = spriteSize;
        light = tint+vec3(.15,.22,.29)*(influence+.51*spread);
      }`,
    fragmentShader: `
      uniform float reveal;
      varying vec3 light;
      varying float diameter;
      varying float spriteSize;
      void main() {
        // Keep the centre solid and antialias just the outermost device pixel.
        float edge = length(gl_PointCoord - vec2(.5)) * spriteSize - .5 * diameter;
        float coverage = 1. - smoothstep(-.5, .5, edge);
        if (coverage < .075) discard;
        gl_FragColor = vec4(light, reveal * coverage);
      }`,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  let cores: ReturnType<typeof createTowerCores> | undefined
  function aim(view: Camera, w: number, h: number) {
    camera.aspect = w / h
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / (2.38 * Math.min(w, h))))
    camera.updateProjectionMatrix()
    const { target: height, yaw, pitch, distance } = view
    const horizon = distance * Math.cos(pitch)
    camera.position.set(horizon * Math.sin(yaw), height + distance * Math.sin(pitch), horizon * Math.cos(yaw))
    camera.lookAt(0, height, 0)
    camera.updateMatrixWorld()
    target.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  }
  function paint(view: Camera, w: number, h: number, ratio: number, time: number, reveal = 1) {
    cores ??= createTowerCores(scene)
    cores.update(view, reveal)
    material.uniforms.reveal.value = reveal
    material.uniforms.dpr.value = ratio
    drift.needsUpdate = cloud.motion.step(view, time, w / ratio, h / ratio)
    material.uniforms.spread.value = Math.sin(view.mix * Math.PI)
    aim(view, w, h)
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.tint.needsUpdate = true
    geometry.attributes.radius.needsUpdate = true
    renderer.render(scene, camera)
  }
  return {
    canvas,
    paint,
    rest() {
      arctic?.rest()
    },
    measure: journey.measure,
    begin(w: number, h: number) {
      resize(w, h)
      renderer.setViewport(0, 0, w, h)
      renderer.clear()
    },
    clearDepth() {
      renderer.clearDepth()
    },
    viewport(x: number, y: number, w: number, h: number) {
      renderer.setViewport(Math.round(x), Math.round(canvas.height - y - h), Math.round(w), Math.round(h))
      renderer.clearDepth()
    },
    travel(time: number, x: number, y: number, ratio: number, speed: number, intensity: number) {
      renderer.setViewport(0, 0, canvas.width, canvas.height)
      journey.draw(renderer, time, x, y, ratio, speed, intensity)
    },
    sculpture(w: number, h: number, frame: Omit<SculptureFrame, 'target'>, view: Camera) {
      arctic ??= createArctic(small, renderer, cloud)
      aim(view, w, h)
      arctic.draw(w, h, { ...frame, target })
    },
    dispose() {
      journey.dispose()
      arctic?.dispose()
      cores?.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
