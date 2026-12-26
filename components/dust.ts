import * as THREE from 'three'

// One point writes exactly one texel to each attachment. The render pass samples
// the same index, so a rotating or deforming rest pose never resets the spring.
export function createDust(renderer: THREE.WebGLRenderer, geometry: THREE.BufferGeometry) {
  const width = 768
  const rows = Math.ceil(geometry.getAttribute('position').count / width)
  const floating = renderer.extensions.has('EXT_color_buffer_float')
  function makeTarget() {
    return new THREE.WebGLRenderTarget(width, rows, {
      count: 2,
      depthBuffer: false,
      stencilBuffer: false,
      type: floating ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    })
  }
  let read = makeTarget(),
    write = makeTarget()
  const uniforms = {
    offsets: { value: read.textures[0] },
    velocities: { value: read.textures[1] },
    rest: { value: new THREE.Matrix4() },
    stroke: { value: new THREE.Vector4() },
    impulse: { value: 0 },
    radius: { value: 1 },
    dt: { value: 0 },
    time: { value: 0 },
    initial: { value: true },
  }
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthWrite: false,
    depthTest: false,
    blending: THREE.NoBlending,
    uniforms,
    defines: { BYTE_STATE: Number(!floating) },
    vertexShader: `
      in vec4 flight,details;
      uniform mat4 rest;
      uniform float time;
      out vec3 origin;
      out vec4 seed;
      void main(){
        vec3 p=position;
        if(details.w>.5){
          float a=.078+.036*sin(time*.82);
          p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-vec2(0.,1.38))+vec2(0.,1.38);
        }
        origin=(rest*vec4(p,1.)).xyz;
        seed=flight;
        ivec2 pixel=ivec2(gl_VertexID%768,gl_VertexID/768);
        gl_Position=vec4((vec2(pixel)+.5)/vec2(768.,${rows}.)*2.-1.,0.,1.);
        gl_PointSize=1.;
      }`,
    fragmentShader: `
      precision highp sampler2D;
      uniform sampler2D offsets,velocities;
      uniform float impulse,radius,dt,time;
      uniform bool initial;
      uniform vec4 stroke;
      in vec4 seed;
      in vec3 origin;
      layout(location=0) out vec4 nextOffset;
      layout(location=1) out vec4 nextVelocity;
      void main(){
        ivec2 id=ivec2(gl_FragCoord.xy);
        vec4 state=texelFetch(offsets,id,0);
        vec3 x=state.xyz;
        vec3 v=texelFetch(velocities,id,0).xyz;
        #if BYTE_STATE
          x=(x-128./255.)*6.;
          v=(v-128./255.)*40.;
        #endif
        if(initial || state.w==0.){x=vec3(0.);v=vec3(0.);}
        vec3 p=origin+x;
        vec2 strokeDir=stroke.zw-stroke.xy;
        float len=max(.00001,length(strokeDir));
        vec2 direction=strokeDir/len;
        // Sweep the entire segment between input samples, including fast passes.
        vec2 delta=p.xy*(13.4/max(4.,-p.z))-stroke.xy;
        delta-=direction*clamp(dot(delta,direction),0.,len);
        float d=length(delta);
        float influence=1.-smoothstep(.0,radius*(.78+.44*seed.w),d);
        vec3 curl=sin(origin.yzx*3.6+x.zxy*1.9+time*2.+seed.z*1.4)
          -cos(origin.zxy*2.8-time+seed.xyz);
        if(impulse>0. && influence>0.){
          vec2 outward=delta/(d+.16);
          vec2 across=vec2(-direction.y,direction.x);
          vec2 flow=direction*(.93+seed.x*.78)+across*.58*seed.y;
          vec3 kick=vec3(flow+.48*outward,seed.z*1.04)+curl*.19;
          float mass=.2+1.12*seed.w;
          v+=kick*influence*impulse*mass;
          v/=max(1.,length(v)/18.);
        }
        // Damped, undercritical springs with a distribution of natural frequencies.
        // Substeps bound the integration error at low refresh rates.
        float rate=4.25+3.3*seed.w;
        float drag=rate*(1.23+.31*seed.z);
        float h=dt*.25;
        for(int i=0;i<4;++i){
          vec3 acceleration=-rate*rate*x-drag*v+curl*min(1.,length(x))*3.4;
          v+=h*acceleration;
          x+=h*v;
        }
        #if BYTE_STATE
          x=x/6.+128./255.;
          v=v/40.+128./255.;
        #endif
        nextOffset=vec4(x,1.);
        nextVelocity=vec4(v,1.);
      }`,
  })
  const scene = new THREE.Scene()
  const integrator = new THREE.Points(geometry, material)
  integrator.frustumCulled = false
  scene.add(integrator)
  let remaining = 0,
    last = 0
  const sample = {
    offsets: { value: read.textures[0] },
    disturbed: { value: false },
    byteState: { value: !floating },
  }
  return {
    sample,
    rest() {
      // Background time must not preserve a stale stroke in either buffer.
      remaining = 0
      sample.disturbed.value = false
    },
    update(camera: THREE.Camera, model: THREE.Object3D, time: number, dt: number, stroke: Stroke) {
      if (dt <= 0) return
      // The sculpture may have left the viewport for several seconds.
      if (time - last > 2.45) remaining = 0
      last = time
      uniforms.initial.value = remaining <= 0
      remaining = stroke.strength > 0 ? 2.45 : remaining - dt
      sample.disturbed.value = remaining > 0
      if (!sample.disturbed.value) return
      model.updateMatrixWorld()
      camera.updateMatrixWorld()
      uniforms.rest.value.multiplyMatrices(camera.matrixWorldInverse, model.matrixWorld)
      uniforms.time.value = time
      uniforms.dt.value = dt
      uniforms.stroke.value.set(stroke.ax, stroke.ay, stroke.bx, stroke.by)
      uniforms.impulse.value = stroke.strength
      uniforms.radius.value = stroke.radius
      uniforms.offsets.value = read.textures[0]
      uniforms.velocities.value = read.textures[1]
      const target = renderer.getRenderTarget()
      renderer.setRenderTarget(write)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setRenderTarget(target)
      sample.offsets.value = write.textures[0]
      const tmp = read
      read = write
      write = tmp
    },
    dispose() {
      read.dispose()
      write.dispose()
      material.dispose()
    },
  }
}
export type Stroke = { ax: number; ay: number; bx: number; by: number; radius: number; strength: number }
