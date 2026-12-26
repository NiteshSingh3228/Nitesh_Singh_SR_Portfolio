import * as THREE from 'three'

// Coordinates are in the camera's local frame. Reuse each particle's index
// across landmarks so reversing a scroll follows exactly the same arc.
function landmark(id: string, count: number) {
  const xyz = new Float32Array(count * 3)
  const { sin, cos, PI } = Math
  for (let i = 0; i < count; i++) {
    const u = (i * 0.618033989) % 1,
      v = (i * 0.754877666) % 1
    const a = u * 2 * PI,
      b = 2 * v - 1,
      lane = i % 6
    const t = 2 * u - 1,
      r = Math.sqrt(1 - b * b)
    let x = t,
      y = b,
      z = 0
    switch (id) {
      case 'project-list':
        x = t * 1.8
        y = 0.26 * sin(t * 4 + b) + b * 0.32
        z = b
        break
      case 'about':
        x = cos(a) * (0.76 + 0.19 * b)
        y = sin(a) * 0.57 + 0.24 * cos(a + lane * 0.51)
        z = b * 0.65
        break
      case 'education':
        x = t
        y = Math.abs(t) * 0.51 - 0.53 + lane * 0.14
        z = b * 0.72
        break
      case 'skills':
        x = r * cos(a)
        y = b
        z = r * sin(a)
        break
      case 'experience':
        x = t * 1.3
        y = Math.floor(4 * u) * 0.28 + v * 0.14 - 0.57
        z = b * 0.66
        break
      case 'hackathons':
        x = t * 1.2
        y = 0.41 * sin(a + lane * 0.52) + b * 0.065
        z = b * 0.35
        break
      case 'certifications':
        x = cos(a) * (0.84 + b * 0.14)
        y = sin(a) * (0.84 + b * 0.14)
        z = 0.23 * cos(a * 12) + b * 0.21
        break
      case 'achievements':
        x = r * cos(a)
        y = 0.68 * sin(3 * a) + b * 0.16
        z = r * sin(a)
        break
      case 'github':
        x = t * 1.3
        y = (lane - 2.5) * 0.34 * Math.sin(u * PI) ** 3 + b * 0.035
        z = b * 0.45
        break
      case 'activity':
        x = t * 1.4
        y = 0.39 * sin(a * 1.42) + 0.22 * cos(a * 4) + b * 0.12
        z = v * 0.75
        break
      case 'beyond':
        x = t * 1.6
        y = 0.26 * Math.cos(4 * t + v * 5) + 0.4 * sin(b * 4)
        z = b
        break
      case 'resume':
        x = t * 0.86
        y = b * 0.97
        z = 0.35 * t * t + lane * 0.07
        break
      case 'contact':
        x = cos(a)
        y = 0.86 * sin(2 * a) * 0.58 + b * 0.11
        z = b * 0.34
        break
      case 'footer':
        x = 1.9 * t
        y = 0.12 * sin(a * 2 + b) + b * 0.054
        z = b * 0.2
        break
    }
    xyz.set([x, y, z], i * 3)
  }
  return new THREE.BufferAttribute(xyz, 3)
}

export function createJourney(small: boolean) {
  const count = small ? 9000 : 18000
  const geometry = new THREE.BufferGeometry()
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  const uniforms = {
    clock: { value: 0 },
    progress: { value: 0 },
    depth: { value: 0 },
    visibility: { value: 0 },
    pointer: { value: new THREE.Vector2() },
    anchor: { value: new THREE.Vector2() },
    size: { value: new THREE.Vector2() },
    ratio: { value: 1 },
    strength: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      attribute vec3 dest;
      uniform float clock,progress,depth,visibility,ratio,strength;
      uniform vec2 anchor,pointer,size;
      varying float light,diameter;
      float rand(float n){
        return fract(52.982*fract(n*.06711056));
      }
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        float i=float(gl_VertexID);
        vec3 seed=vec3(rand(i),rand(i*2.37),rand(i*.73));
        float f=smoothstep(.0,1.,progress+.25*(seed.x-.5)*sin(progress*3.14159));
        float spread=sin(f*3.14159);
        vec3 p=mix(position,dest,f);
        vec3 path=seed-.5;
        path.xy=turn(spread*2.2+seed.z)*path.xy;
        p+=path*(.05+spread*(.28+seed.z*1.43));
        // A foreground drift, a shaped midground and distant sparks.
        if(seed.y<.12) p+=vec3(path.xy*3.,.61*path.z);
        p.y+=.045*sin(clock*.6+seed.x*6.+p.x*4.);
        p.xz=turn(.26*sin(clock*.27)+.31*depth+pointer.x*.19)*p.xz;
        p.yz=turn(.19*cos(depth*2.3)+pointer.y*.14)*p.yz;
        p.xy=turn(.22*sin(depth*1.33)-.2)*p.xy;
        float lens=3.4/(3.65-p.z-.61*spread);
        vec2 point=anchor+size*lens*p.xy+pointer*.041*p.z;
        gl_Position=vec4(point,0.,1.);
        diameter=(.54+seed.x*.71)*ratio*clamp(lens,.64,1.4);
        gl_PointSize=ceil(diameter+1.);
        float edge=smoothstep(.37,.91,abs(point.x));
        light=(.115+.35*edge+.16*spread+strength*.115)*visibility*(.56+.44*seed.y);
      }`,
    fragmentShader: `
      varying float light,diameter;
      void main(){
        float d=length(gl_PointCoord-.5)*ceil(diameter+1.);
        gl_FragColor=vec4(.54,.81,1.,light*(1.-smoothstep(-.5,.5,d-diameter*.5)));
      }`,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  const stops = Array.from(document.querySelectorAll<HTMLElement>('#project-list,main>section[id],footer'))
    .filter((el) => el.id !== 'hero' && el.id !== 'projects')
    .map((el) => ({ el, id: el.id || 'footer', y: 0, shape: landmark(el.id || 'footer', count) }))
  function measure() {
    const end = document.documentElement.scrollHeight - innerHeight
    // Reserve space for the shorter final sections even on very tall screens.
    let limit = end
    for (let i = stops.length - 1; i >= 0; i--) {
      const stop = stops[i]
      const rect = stop.el.getBoundingClientRect()
      stop.y =
        stop.id === 'footer'
          ? end
          : Math.min(limit, rect.top + scrollY + Math.min(rect.height, innerHeight) * 0.5 - innerHeight * 0.5)
      limit = stop.y - innerHeight * (stop.id === 'footer' ? 0.42 : 0.18)
    }
  }
  let current = -1
  return {
    measure,
    draw(
      renderer: THREE.WebGLRenderer,
      time: number,
      x: number,
      y: number,
      ratio: number,
      strength: number,
      intensity: number,
    ) {
      if (stops.length < 2) return
      const start = stops[0].y
      if (scrollY < start - innerHeight) return
      let n = 0
      while (n < stops.length - 2 && scrollY >= stops[n + 1].y) n++
      if (n !== current) {
        geometry.setAttribute('position', stops[n].shape)
        geometry.setAttribute('dest', stops[n + 1].shape)
        current = n
      }
      const t = THREE.MathUtils.clamp((scrollY - stops[n].y) / Math.max(1, stops[n + 1].y - stops[n].y), 0, 1)
      const ease = t * t * (3 - 2 * t)
      const depth = n + ease
      const end = depth - (stops.length - 2)
      const side = (k: number) => (k % 2 ? -0.68 : 0.71)
      const aspect = innerWidth / innerHeight
      const a = side(n) * (1 - ease) + side(n + 1) * ease
      uniforms.anchor.value.set(
        a * (1 - Math.max(0, end)),
        0.27 * Math.cos(depth * 1.35) - 0.76 * Math.max(0, end),
      )
      uniforms.pointer.value.set(x - 0.5, 0.5 - y)
      uniforms.size.value.set(Math.min(0.82, 0.67 / aspect), Math.min(0.75, 0.82 * aspect))
      uniforms.progress.value = t
      uniforms.depth.value = depth
      uniforms.ratio.value = ratio
      uniforms.strength.value = strength
      uniforms.visibility.value = intensity * THREE.MathUtils.smoothstep(scrollY, start - innerHeight, start)
      uniforms.clock.value = time
      renderer.render(scene, camera)
    },
    dispose() {
      // All landmark attributes are uploaded once, even on a long reverse scroll.
      for (const stop of stops) geometry.setAttribute(stop.id, stop.shape)
      geometry.dispose()
      material.dispose()
    },
  }
}
