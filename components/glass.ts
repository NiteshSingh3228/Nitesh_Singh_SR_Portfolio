import * as THREE from 'three'

// A cleaved ice prism. The broad faces stay clear enough to read the inlay,
// while the ends erode into smaller, irregular facets.
function shardGeometry() {
  const positions: number[] = [],
    indices: number[] = []
  const rim = [
    [-1.16, 0.82],
    [-0.86, 1.04],
    [0.89, 1.01],
    [1.35, 0.69],
    [1.42, 0.25],
    [1.29, -0.66],
    [0.84, -1.02],
    [-0.76, -0.97],
    [-1.32, -0.57],
    [-1.44, 0.16],
    [-1.33, 0.67],
  ]
  const rings = [
    [-2.58, 0.008],
    [-2.55, 0.52],
    [-2.49, 0.82],
    [-2.39, 0.92],
    [-2.2, 0.98],
    [-1.97, 1],
    [-1.44, 1.01],
    [-0.56, 1],
    [0.54, 0.99],
    [1.44, 1.015],
    [1.98, 1],
    [2.22, 0.98],
    [2.41, 0.9],
    [2.5, 0.75],
    [2.55, 0.48],
    [2.56, 0.008],
  ]
  let seed = 329
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  const steps = 9,
    width = rim.length * steps
  rings.forEach(([y, scale], row) => {
    for (let i = 0; i < width; i++) {
      const j = Math.floor(i / steps)
      const [ax, az] = rim[j],
        [bx, bz] = rim[(j + 1) % rim.length]
      const t = (i % steps) / steps
      const frost = THREE.MathUtils.smoothstep(Math.abs(y), 1.65, 2.55)
      const roughness = 0.022 + 0.195 * frost
      const x = scale * (ax + t * (bx - ax) + random() * roughness)
      const z = scale * (az + t * (bz - az) + random() * roughness)
      positions.push(x, y + frost * (Math.sin(4 * x + z * 2) * 0.083 + random() * 0.2 + 0.09 * x), z)
      if (!row) continue
      const a = row * width + i,
        b = row * width + ((i + 1) % width)
      indices.push(a - width, b - width, a, b - width, b, a)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function monogram() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.scale(8, 8)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 3.6
  ctx.strokeStyle = 'white'
  ctx.stroke(new Path2D('M7 45 13 20l13 25 6-25 M56 22c-5-4-17-4-19 3-2 8 16 6 14 14-2 7-14 9-20 3'))
  return new THREE.CanvasTexture(canvas)
}

export function createCrystal() {
  const geometry = shardGeometry()
  const landscape = new THREE.TextureLoader().load('/images/glacier.webp')
  landscape.wrapS = landscape.wrapT = THREE.MirroredRepeatWrapping
  const seal = monogram()
  const uniforms = {
    clock: { value: 0 },
    reveal: { value: 0 },
    cursor: { value: new THREE.Vector2() },
    proximity: { value: 0 },
    environment: { value: landscape },
    seal: { value: seal },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
    varying vec3 local,eye,norm;
    void main(){
      local=position;
      vec4 p = modelViewMatrix*vec4(position,1.);
      eye=p.xyz;
      norm=normalMatrix*normal;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    uniform sampler2D environment,seal;
    uniform float clock,reveal,proximity;
    uniform vec2 cursor;
    varying vec3 local,eye,norm;
    float hash(vec2 p){
      vec3 p3 = fract(vec3(p.xyx) * .1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    vec3 sky(vec3 ray){
      vec2 uv=vec2(.5+atan(ray.x,ray.z)/6.283,.4+.76*ray.y);
      vec3 env=texture2D(environment,uv).rgb;
      float light=pow(max(0.,1.-abs(ray.y-.25)),24.);
      light+=pow(max(0.,dot(ray,normalize(vec3(-.81,.42,.2)))),11.);
      light+=.68*pow(max(0.,dot(ray,normalize(vec3(.88,.05,-.4)))),42.);
      return env+vec3(.79,.95,1.)*light;
    }
    float wire(vec2 p){
      p.y*=1.1547;
      p.x+=p.y*.5;
      vec3 d = abs(fract(vec3(p,p.x-p.y)+.5)-.5);
      float line = min(d.x,min(d.y,d.z));
      return 1.-smoothstep(0.,max(.026,fwidth(line)*1.45),line);
    }
    void main(){
      vec2 uv=local.xy+.64*local.z;
      float n0=noise(uv*9.);
      float n1=noise(uv*38.);
      float grain=hash(floor(gl_FragCoord.xy));
      float freeze=(reveal*7.4-3.7)-local.y+.43*n0+.19*n1;
      if(freeze<0.)discard;
      vec3 view=normalize(-eye);
      float chipped=smoothstep(1.76,2.62,abs(local.y)+n0*.22);
      float side=smoothstep(.78,1.36,abs(local.x));
      float border=max(chipped,side);
      float frost=noise(vec2(uv.x*67.,uv.y*5.))*.55+n1*.25+grain*.20;
      vec3 flatN=normalize(cross(dFdx(eye),dFdy(eye)));
      vec3 n=normalize(mix(norm,flatN,.28+.32*chipped)
        +(vec3(frost,n0,n1)-.5)*(.044+border*.28));
      vec3 ray=reflect(-view,n);
      float facing=max(0.,dot(view,n));
      float rim=pow(1.-facing,2.);
      vec3 bent=refract(-view,n,.755);
      vec3 back=normalize(.74*view+.25*n+vec3(.18*sin(local.y*2.),.21*cos(local.x*3.),0.));
      vec3 inside=reflect(bent,back);
      vec3 ice=vec3(.57,.79,.95);
      vec3 transmitted=sky(inside)*ice;
      vec3 reflection=sky(ray);
      vec3 color=mix(transmitted,reflection,.24+rim*.68);
      color+=ice*(.06+rim*.56+border*.04);
      // Internal reflection with prismatic separation along the edge fractures.
      vec3 edge=sky(reflect(bent,normalize(n+vec3(.18,.24,.35))));
      color+=border*(.16*edge+.29*vec3(sky(ray+.038).r,reflection.g,sky(ray-.038).b));
      float mist=smoothstep(.39,.95,frost)*border;
      color=mix(color,vec3(.81,.93,1.),.48*mist);
      vec3 inlay=local+bent*min(1.35,abs(local.z)/max(.2,abs(bent.z)));
      vec2 sealUV=vec2(.5)+vec2(local.z<0.?-1.:1.,1.)*(local.xy*.55+inlay.xy*.45)/2.48;
      sealUV+=.012*(n0-.5)+.019*border*(frost-.45);
      float split=.003+.017*border;
      vec3 ink=vec3(texture2D(seal,sealUV-split).a,texture2D(seal,sealUV).a,texture2D(seal,sealUV+split).a);
      float readable=smoothstep(.55,.95,abs(local.z))*(1.-rim);
      color=mix(color,color*.54+.022,readable);
      color+=ink*vec3(.85,.96,1.)*readable;
      float scan=exp(-3.6*abs(local.y-2.9*sin(clock*.62)));
      float brush=proximity*exp(-1.6*dot(cursor-eye.xy,cursor-eye.xy));
      float grid=wire(local.xy*6.3+local.z*.4);
      color+=ice*(grid*(.09+scan*.46+brush*.65)+.16*scan+.24*brush);
      color+=vec3(.61,.93,1.)*(exp(-5.*freeze)+.42*pow(max(0.,dot(ray,normalize(vec3(-.3,.5,.8)))),55.));
      gl_FragColor=vec4(color+(grain-.5)*.047,1.);
    }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  return {
    mesh,
    uniforms,
    dispose() {
      geometry.dispose()
      material.dispose()
      landscape.dispose()
      seal.dispose()
    },
  }
}
