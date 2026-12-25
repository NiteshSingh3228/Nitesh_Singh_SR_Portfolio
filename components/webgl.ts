import * as THREE from 'three'
import type { Camera, Cloud } from './renderFlight'

export function createView(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, cloud: Cloud) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40)
  const scene = new THREE.Scene()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(cloud.position, 3).setUsage(THREE.DynamicDrawUsage),
  )
  geometry.setAttribute('tint', new THREE.BufferAttribute(cloud.color, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('radius', new THREE.BufferAttribute(cloud.size, 1).setUsage(THREE.DynamicDrawUsage))
  const material = new THREE.ShaderMaterial({
    uniforms: { dpr: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 tint;
      attribute float radius;
      uniform float dpr;
      varying vec3 light;
      varying float diameter;
      varying float spriteSize;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * eye;
        diameter = clamp(radius * sqrt(6. / -eye.z), 1.25, 9.) * dpr;
        spriteSize = ceil(diameter + 1.);
        gl_PointSize = spriteSize;
        light = tint;
      }`,
    fragmentShader: `
      varying vec3 light;
      varying float diameter;
      varying float spriteSize;
      void main() {
        // Keep the centre solid and antialias just the outermost device pixel.
        float edge = length(gl_PointCoord - vec2(.5)) * spriteSize - .5 * diameter;
        float coverage = 1. - smoothstep(-.5, .5, edge);
        gl_FragColor = vec4(light, coverage);
      }`,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  function paint(view: Camera, w: number, h: number, ratio: number) {
    material.uniforms.dpr.value = ratio
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / (2.38 * Math.min(w, h))))
      camera.updateProjectionMatrix()
    }
    const { target, yaw, pitch, distance } = view
    const horizon = distance * Math.cos(pitch)
    camera.position.set(
      horizon * Math.sin(yaw),
      target + distance * Math.sin(pitch),
      horizon * Math.cos(yaw),
    )
    camera.lookAt(0, target, 0)
    for (const attr of Object.values(geometry.attributes)) attr.needsUpdate = true
    renderer.render(scene, camera)
  }
  return {
    canvas,
    paint,
    dispose() {
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
