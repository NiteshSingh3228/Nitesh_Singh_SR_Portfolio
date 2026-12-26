import * as THREE from 'three'
import { createIconVolume, polarBear } from './polarBear'
import { createDust, type Stroke } from './dust'
import { cameraAt, type Cloud } from './renderFlight'
import { createCrystal } from './glass'

export type SculptureFrame = {
  time: number
  x: number
  y: number
  turn: number
  lift: number
  scroll: number
  opening: number
  hover: number
  crystal: number
  icon?: SVGSVGElement
  paused: boolean
  stroke: Stroke
  ratio: number
  target: THREE.Matrix4
}

// Projected rings behind the sculpture. Evaluate the bloom analytically so
// mobile displays don't need full-resolution postprocessing buffers.
function lightStage() {
  const uniforms = { clock: { value: 0 }, power: { value: 1 }, shard: { value: 0 }, strength: { value: 1 } }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;
      void main(){v=position.xy*8.2;gl_Position=vec4(position.xy*2.,.9999,1.);}`,
    fragmentShader: `
      varying vec2 v;
      uniform float clock,power,shard,strength;
      float glow(float d,float w){ return exp(-abs(d)/w); }
      float ring(float r,float radius,float w){
        float d=abs(r-radius);
        return 1.-smoothstep(w,w+fwidth(r),d);
      }
      void main(){
        vec2 floorUV=vec2(v.x,(v.y+2.98)*5.9);
        vec2 topUV=vec2(v.x,(v.y-3.32)*6.8);
        float r=length(floorUV), t=length(topUV);
        float a=atan(floorUV.y,floorUV.x);
        float b=atan(topUV.y,topUV.x);
        float fade=1.-smoothstep(3.45,4.08,max(abs(v.x),abs(v.y)));
        float rotate=.5+.5*cos(a*3.+clock*.84);
        float cuts=smoothstep(-.97,-.9,cos(b*3.-clock*.66));
        float mask=1.-shard*.83;
        float base=ring(r,2.67,.068)*.85+ring(r,2.91,.012)*.37+ring(r,2.12,.041)*.48;
        base+=.47*glow(r-2.65,.42)+.24*glow(r-2.13,.24);
        base+=.45*ring(r,3.11,.055)*smoothstep(.55,.92,cos(a*124.));
        base*=.61+.39*rotate;
        float crown=ring(t,1.87,.099)*cuts+glow(t-1.87,.42)*.58+ring(t,2.13,.012)*.34;
        float column=1.-smoothstep(1.05,2.6,abs(v.x)+v.y*.12);
        float haze=column*(.05+.32*glow(v.y-3.31,.53)+.32*glow(v.y+2.92,.59));
        vec2 p=v*vec2(5.,5.77)+vec2(0.,clock*.17);
        vec3 lattice=abs(fract(vec3(p.x-p.y*.5,p.x+p.y*.5,p.y)+.5)-.5);
        float threads=1.-smoothstep(0.,.051,min(lattice.x,min(lattice.y,lattice.z)));
        float curtain=glow(abs(v.x)-(2.29-v.y*.115),.32)*(1.-smoothstep(2.,3.12,abs(v.y)));
        float beam=(crown+base)*power*mask;
        vec3 color = vec3(.55,.83,1.)*(beam+haze+.066*curtain+threads*curtain*.20);
        color+=vec3(.72,.91,1.)*beam*beam;
        float shadow=.65*(1.-smoothstep(.95,2.95,r));
        float alpha=clamp(color.b+shadow,.001,1.);
        gl_FragColor=vec4((color+vec3(.045,.082,.14)*shadow)/alpha,alpha*fade*strength);
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(), material)
  mesh.renderOrder = -2
  mesh.frustumCulled = false
  return { mesh, uniforms }
}

function flurries() {
  const flakes = new Float32Array(1750 * 3)
  for (let i = 0; i < flakes.length; i++) flakes[i] = Math.random() * 14 - 7
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(flakes, 3))
  return new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { clock: { value: 0 }, scale: { value: 1 }, gust: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
      uniform float clock,scale,gust;
      varying float intensity;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-clock*.26+7.,14.)-7.;
        p.x+=.36*sin(p.z*10.+clock*.58)+gust*sin(p.y*1.3+clock);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float depth=13./-eye.z;
        vec2 uv=gl_Position.xy/gl_Position.w;
        intensity=(.49+.28*sin(p.x*15.+clock)+gust*.36)*(1.-smoothstep(.76,1.,max(abs(uv.x),abs(uv.y))));
        float flare=pow(.5+.5*cos(position.y*122.),28.);
        gl_PointSize=max(2.,scale*depth*(2.4+1.0*sin(position.y*335.)+flare*6.));
      }`,
      fragmentShader: `
      varying float intensity;
      void main(){
        float d=length(gl_PointCoord-.5);
        float light=.7*exp(-85.*d*d)+.32*exp(-16.*d*d);
        gl_FragColor=vec4(.82,.95,1.,light*intensity);
      }`,
    }),
  )
}

function snowSculpture(geometry: THREE.BufferGeometry, dust: ReturnType<typeof createDust>) {
  const uniforms = {
    clock: { value: 0 },
    scale: { value: 1 },
    burst: { value: 0 },
    phase: { value: 0 },
    iconMix: { value: 0 },
    crystalMatrix: { value: new THREE.Matrix4() },
    cursor: { value: new THREE.Vector2() },
    ...dust.sample,
    target: { value: new THREE.Matrix4() },
    travel: { value: 0 },
    pixelRatio: { value: 1 },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec4 details,flight;
      attribute vec3 icon,city;
      uniform mat4 target;
      uniform float travel;
      uniform float clock,scale,burst,phase,pixelRatio,iconMix;
      uniform highp sampler2D offsets;
      uniform bool disturbed,byteState;
      uniform mat4 crystalMatrix;
      varying vec3 tint;
      varying float diameter,sprite,fade;
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        vec3 local=position;
        vec3 n=normal;
        // The cub tilts its head independently of the shoulders.
        if(details.w>.5){
          mat2 tilt=turn(.078+.036*sin(clock*.82));
          local.xy=tilt*(local.xy-vec2(0.,1.38))+vec2(0.,1.38);
          n.xy=tilt*n.xy;
        }
        vec4 eye=modelViewMatrix*vec4(local,1.);
        vec3 unit=normalize(normalMatrix*n);
        float diffuse=dot(unit,normalize(vec3(.71,.88,.58)));
        float back=max(0.,dot(unit,normalize(vec3(-.65,.4,-.68))));
        float rim=pow(1.-max(0.,unit.z),3.);
        vec3 white=mix(vec3(.36,.49,.68),vec3(1.08,1.12,1.15),smoothstep(-.64,1.08,diffuse));
        white+=vec3(.49,.68,.8)*(rim*.27+back*.39+max(0.,-unit.y)*.13);
        tint=white*details.y*(.955+flight.w*.075);
        if(details.x>.5){
          float spec=pow(max(0.,dot(unit,normalize(vec3(.19,.49,1.)))),21.);
          tint=vec3(.036,.061,.092)+vec3(.065,.092,.12)*max(0.,diffuse)+vec3(.14,.18,.22)*spec;
          if(details.x==2.)tint=mix(tint,white,.34);
          if(details.x==3.)tint=vec3(1.);
        }
        vec3 displacement=vec3(0.);
        if(disturbed){
          displacement=texelFetch(offsets,ivec2(gl_VertexID%768,gl_VertexID/768),0).xyz;
          if(byteState)displacement=(displacement-128./255.)*6.;
        }
        float mixPoint=smoothstep(.22,.78,phase+.23*(flight.w-.5));
        float scatter=max(burst,sin(phase*3.141593));
        float force=smoothstep(.015,1.1,length(displacement));
        float radius=details.z;
        if(phase>0.){
          // Map every grain onto the faces of the prism as the ice forms.
          vec3 goal=vec3(flight.xy,flight.z);
          goal/=max(.01,max(abs(goal.x),max(abs(goal.y),abs(goal.z))));
          goal*=vec3(1.23,2.38,.89);
          vec4 target=viewMatrix*crystalMatrix*vec4(goal,1.);
          eye=mix(eye,target,mixPoint);
          tint=mix(tint,vec3(.75,.91,1.),mixPoint);
        }
        if(iconMix>0.){
          vec3 logo=icon;
          logo.xz=turn(.32*sin(clock*1.1))*logo.xz;
          eye=mix(eye,viewMatrix*vec4(logo,1.),smoothstep(.18,.84,iconMix));
          tint=mix(tint,vec3(.79,.91,1.)*(.76+icon.z*.8+.2*flight.w),iconMix);
          radius=mix(radius,.016,iconMix);
        }
        vec2 wind=turn(scatter*2.5+flight.z)*flight.xy;
        vec2 drift=wind*2.42+vec2(.75*sin(local.y*1.6+clock),flight.z*.52);
        vec2 vortex=turn(local.y*.77+flight.z+travel*4.)*vec2(1.67+.7*flight.x,.67*flight.y);
        eye.xy+=scatter*mix(drift,vortex+.52*wind,sin(travel*3.14159));
        eye.z+=scatter*flight.z*3.5;
        eye.xyz+=displacement*(1.-max(iconMix,mixPoint));
        float heat=clamp(force+scatter,0.,1.);
        tint=mix(tint,vec3(.68,.86,1.),heat*(.16+.48*flight.w));
        gl_Position=projectionMatrix*eye;
        float q=smoothstep(.08,.93,travel+.14*(flight.w-.5)*sin(travel*3.14159));
        if(travel>0.){
          vec4 goal=target*vec4(city,1.);
          gl_Position=mix(gl_Position,goal,q);
          tint=mix(tint,vec3(.38,.75,1.),q);
        }
        float distanceToCenter=length(gl_Position.xy/gl_Position.w);
        fade=(1.-smoothstep(.79,1.,distanceToCenter))*(1.-.49*scatter*scatter);
        fade*=.82+.18*flight.w;
        fade*=1.-smoothstep(.49,.97,travel)*(.78+.22*smoothstep(.68,.99,travel));
        diameter=clamp(radius*scale/(-eye.z),.74*pixelRatio,1.94*pixelRatio);
        if(details.x>.5)diameter=max(diameter,1.24*pixelRatio);
        diameter*=1.-heat*(.31+.32*flight.w);
        diameter*=1.-smoothstep(.63,1.,phase);
        if(phase>.61 && flight.w<smoothstep(.61,.995,phase))gl_Position.w=-1.;
        sprite=ceil(diameter+1.);
        gl_PointSize=sprite;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float diameter,sprite,fade;
      void main(){
        float r=length(gl_PointCoord-.5)*sprite;
        float opacity=1.-smoothstep(-.53,.53,r-.5*diameter);
        if(opacity<.04)discard;
        gl_FragColor=vec4(tint,fade*opacity);
      }`,
    transparent: true,
    depthWrite: true,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  return points
}

export function createArctic(small: boolean, renderer: THREE.WebGLRenderer, cloud: Cloud) {
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50)
  const scene = new THREE.Scene()
  const geometry = polarBear(small)
  // The same grains converge on the first project's actual tower samples.
  cloud.update(cameraAt(1), 0)
  const city = new Float32Array(geometry.attributes.position.count * 3)
  for (let i = 0; i < city.length; i += cloud.position.length) {
    city.set(cloud.position.subarray(0, city.length - i), i)
  }
  geometry.setAttribute('city', new THREE.BufferAttribute(city, 3))
  const dust = createDust(renderer, geometry)
  const bear = snowSculpture(geometry, dust)
  const shapeIcon = createIconVolume(bear.geometry)
  let icon: SVGSVGElement | undefined
  let blend = 0,
    last = 0
  const stage = lightStage()
  const snow = flurries()
  const crystal = createCrystal()
  scene.add(stage.mesh, bear, crystal.mesh, snow)
  return {
    rest: dust.rest,
    draw(w: number, h: number, frame: SculptureFrame) {
      const { time, x, y, turn, lift, scroll, opening, hover } = frame
      const dt = Math.min(0.06, time - last)
      last = time
      if (frame.icon && frame.icon !== icon && blend <= 0.48) {
        icon = frame.icon
        shapeIcon(icon)
      }
      blend =
        frame.icon && frame.icon === icon ? Math.min(1, blend + dt * 1.4) : Math.max(0, blend - dt * 1.75)
      if (frame.paused) blend = 0
      const phase = frame.crystal * (1 - blend) * (1 - THREE.MathUtils.smoothstep(scroll, 0, 0.38))
      const size = Math.min(w, h)
      camera.aspect = w / h
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((4.1 * h) / (13.4 * size)))
      camera.position.z = 13.4 - 2.65 * Math.sin(Math.PI * scroll)
      camera.updateProjectionMatrix()
      const scatter = Math.max(
        opening,
        Math.sin(Math.PI * scroll) ** 2.75,
        Math.sin(phase * Math.PI),
        Math.sin(blend * Math.PI) * 0.82,
      )
      const power = stage.uniforms
      power.clock.value = time
      power.power.value = 0.78 + 0.35 * scatter + 0.065 * Math.sin(time * 1.5)
      power.shard.value = phase
      power.strength.value = 1 - THREE.MathUtils.smoothstep(scroll, 0, 0.38)
      const particles = snow.material.uniforms
      particles.clock.value = time
      particles.scale.value = size / 650
      particles.gust.value = scatter
      snow.visible = scroll < 0.96
      const coat = bear.material.uniforms
      coat.phase.value = phase
      coat.travel.value = scroll
      coat.target.value.copy(frame.target)
      coat.iconMix.value = blend
      coat.clock.value = time
      coat.burst.value = scatter
      coat.scale.value = (13.4 * size) / 8.2
      coat.pixelRatio.value = frame.ratio
      coat.cursor.value.set((x - 0.5) * 8.2, (0.5 - y) * 8.2)

      const sway = Math.sin(time * 0.58)
      const yaw = turn + (x - 0.5) * 0.48 + scroll * 2.3
      const pitch = lift + (y - 0.5) * 0.32 + Math.sin(scroll * Math.PI) * 0.52
      bear.visible = phase < 1
      bear.rotation.set(
        0.035 + pitch,
        yaw - 0.32 + 0.19 * Math.sin(time * 0.46),
        -0.018 + 0.016 * sway,
        'YXZ',
      )
      bear.position.y = 0.078 + 0.063 * Math.sin(time * 1.25)
      crystal.mesh.visible = phase > 0.55
      crystal.mesh.rotation.set(
        0.11 + pitch,
        0.38 + yaw + 0.28 * sway,
        -0.277 + 0.047 * Math.cos(time * 0.47),
        'ZXY',
      )
      crystal.mesh.position.y = 0.083 * Math.sin(time * 1.1)
      crystal.mesh.updateMatrix()
      coat.crystalMatrix.value.copy(crystal.mesh.matrix)
      crystal.uniforms.clock.value = time
      crystal.uniforms.proximity.value = hover
      crystal.uniforms.cursor.value.copy(coat.cursor.value)
      crystal.uniforms.reveal.value = THREE.MathUtils.smoothstep(phase, 0.55, 0.986)
      dust.update(camera, bear, time, frame.paused ? 0 : dt, frame.stroke)
      renderer.render(scene, camera)
    },
    dispose() {
      for (const obj of [bear, snow, stage.mesh]) {
        obj.geometry.dispose()
        obj.material.dispose()
      }
      dust.dispose()
      crystal.dispose()
    },
  }
}
