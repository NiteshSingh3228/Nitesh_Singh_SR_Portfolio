import * as THREE from 'three'
import { towerHeight, type Camera } from './renderFlight'

// Inset opaque cores occlude distant façades while the grains carry the wave.
export function createTowerCores(scene: THREE.Scene) {
  const box = new THREE.BoxGeometry(1, 1, 1)
  const casing = new THREE.MeshPhongMaterial({
    color: 0x22466e,
    specular: 0x99d8ff,
    shininess: 25,
    transparent: true,
    depthWrite: true,
    flatShading: true,
  })
  const towers = new THREE.InstancedMesh(box, casing, 25)
  towers.renderOrder = -1
  const matrix = new THREE.Matrix4()
  for (let i = 0; i < 25; i++) {
    const col = (i % 5) - 2
    const row = Math.floor(i / 5) - 2
    const h = towerHeight(col, row)
    matrix.makeScale(0.36, h - 0.068, 0.36).setPosition(col * 0.66, h / 2 - 0.53, row * 0.66)
    towers.setMatrixAt(i, matrix)
  }
  const light = new THREE.DirectionalLight(0xe3f8ff, 3.1)
  light.position.set(3, 4, -1)
  scene.add(towers, light, new THREE.HemisphereLight(0xb1e1ff, 0x1e2f45, 1.1))

  return {
    update(camera: Camera, reveal: number) {
      const city = Math.max(0, 1 - Math.abs(camera.index + camera.mix - 1))
      casing.opacity = reveal * 0.96 * city ** 6
      casing.depthWrite = casing.opacity > 0.8
      towers.visible = casing.opacity > 0.01
    },
    dispose() {
      towers.dispose()
      box.dispose()
      casing.dispose()
    },
  }
}
