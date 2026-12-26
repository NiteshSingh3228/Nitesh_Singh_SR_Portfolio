import { scrollMotion } from './scrollMotion'
import { network, createLettering } from './particleStudies'
import { terrain } from './SeismicTerrain'
import { createExperience } from './experienceParticles'
import { cameraAt, createCloud, drawCloud } from './renderFlight'
import type { createView } from './webgl'

export function startScenes(quick: boolean) {
  const slots = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'))
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) {
    document.documentElement.classList.add('no-canvas')
    return () => document.documentElement.classList.remove('no-canvas')
  }
  const g = context
  const visible = new Set<HTMLElement>()
  const hero = document.querySelector<HTMLElement>('#hero .terrain')!
  const handle = document.querySelector<HTMLButtonElement>('.sculpture-handle')!
  const stroke = { ax: 0, ay: 0, bx: 0, by: 0, radius: 1, strength: 0 }
  let pointerTime = 0,
    strokeStart = 0
  let social: SVGSVGElement | undefined
  let drag: { id: number; left: number; top: number; turn: number; lift: number } | undefined
  let turn = 0,
    lift = 0,
    destTurn = 0,
    destLift = 0,
    hover = 0,
    brush = 0,
    opening = 1,
    crystal = Number(hero.dataset.model === 'crystal')
  let over = false,
    moved = false
  const flight = document.querySelector<HTMLElement>('.project-flight')!
  const stage = flight.querySelector<HTMLElement>('.stage')!
  const weak = innerWidth < 700 || navigator.hardwareConcurrency <= 4
  // Budget the actual drawing surface so small high-density screens can render at native resolution.
  const pixelBudget = weak ? 2_000_000 : 5_000_000
  let gpu: ReturnType<typeof createView> | undefined
  let cloud: ReturnType<typeof createCloud> | undefined
  let experience: ReturnType<typeof createExperience> | undefined
  let letters: ReturnType<typeof createLettering> | undefined
  let requested = false,
    disposed = false,
    paused = false
  let frame = 0,
    last = 0,
    time = 1,
    x = 0.53,
    z = 0.54,
    tx = x,
    tz = z
  let active: HTMLElement | undefined
  let dirty = true
  function release() {
    const old = gpu
    gpu = undefined
    cloud = undefined
    old?.canvas.remove()
    old?.dispose()
    delete hero.dataset.renderer
    delete art.dataset.renderer
  }

  async function upgrade() {
    if (quick || requested) return
    requested = true
    if (!window.WebGL2RenderingContext) return
    try {
      const webgl = await import('./webgl')
      if (disposed) return
      const surface = document.createElement('canvas')
      const gl = surface.getContext('webgl2', { alpha: true, antialias: !weak })
      if (!gl) return
      surface.setAttribute('aria-hidden', 'true')
      const points = weak && cloud ? cloud : createCloud(weak)
      gpu = webgl.createView(surface, gl, points, weak)
      cloud = points
      hero.dataset.renderer = art.dataset.renderer = 'webgl2'
      gpu.measure()
      surface.addEventListener(
        'webglcontextlost',
        () => {
          if (disposed) return
          release()
          invalidate()
        },
        { once: true },
      )
      invalidate()
    } catch {
      /* The CPU projection stays available when WebGL or its chunk fails. */
    }
  }

  const art = flight.querySelector<HTMLElement>('.flight-art')!
  const controls = flight.querySelector<HTMLElement>('.flight-controls')!
  const descriptions = Array.from(flight.querySelectorAll<HTMLElement>('article > div'))
  const intro = hero.closest('section')!
  let lastY = scrollY,
    speed = 0,
    mouseX = 0.5,
    mouseY = 0.5
  let inertia: ReturnType<typeof scrollMotion> | undefined
  let header = 0,
    anchorMargin = 0
  const clamp = (n: number) => Math.min(1, Math.max(0, n))
  function smooth(n: number) {
    const p = clamp(n)
    return p * p * (3 - 2 * p)
  }
  function measure() {
    header = parseFloat(getComputedStyle(stage).top) || 0
    anchorMargin = parseFloat(getComputedStyle(flight).scrollMarginTop) || header
    gpu?.measure()
    invalidate()
  }
  function projectCamera(progress: number) {
    const view = cameraAt(paused ? Math.round(progress) : progress)
    // Reduce whole-object parallax over the thin road and the lane markings.
    const pan = 1 - 0.46 * smooth(progress - 1)
    view.yaw += 0.09 * Math.sin(time * 0.32) + (x - 0.53) * 0.12 * pan
    view.pitch += (z - 0.54) * 0.08 * pan
    return view
  }

  // Attenuate light behind the incoming text. On phones the same screen
  // space alternates between the project copy and the moving sculpture.
  function protectCopy(surface: HTMLCanvasElement, crossing: boolean, top: number, h: number) {
    const mobile = innerWidth <= 760
    let mask = ''
    const band = (start: number, end: number) => {
      if (start > h + 45 || end < -45) return
      const dim = mobile ? 'transparent' : '#0008'
      mask = `linear-gradient(black ${start - 72}px, ${dim} ${start}px, ${dim} ${end}px, black ${end + 72}px)`
    }
    if (crossing) {
      const bar = controls.getBoundingClientRect()
      band(bar.top, mobile ? descriptions[0].getBoundingClientRect().bottom : bar.bottom)
    } else if (mobile) {
      for (const copy of descriptions) {
        const rect = copy.getBoundingClientRect()
        band(rect.top - top, rect.bottom - top)
      }
    }
    surface.style.maskImage = mask
  }

  // During the journey between the hero and the first project, both models
  // share a moving viewport. At rest we only rasterize their local bounds.
  function draw3D(view: NonNullable<typeof gpu>, points: NonNullable<typeof cloud>) {
    const box = flight.getBoundingClientRect()
    const height = stage.offsetHeight
    const start = height ? box.top + scrollY - header : intro.offsetHeight
    // The chapter anchor includes a small gap above the sticky controls.
    const finish = height ? start + header - anchorMargin : start
    const t = clamp(scrollY / Math.max(1, finish))
    const crossing = !paused && height > 0 && t > 0 && t < 1
    const leaving = height > 0 ? clamp((scrollY - start) / height - 2) : 1
    const inHero = height ? t < 1 : scrollY < intro.offsetHeight
    const local = inHero ? hero : art
    const after = (!inHero && leaving > 0) || (!height && !inHero)
    const fixed = crossing || after
    // Hand back the foreground to its detailed 2D model when it fills the
    // viewport. Keep the GPU context alive but skip empty background draws.
    let intensity = 1
    if (after && active && active !== hero && active !== art) {
      const rect = active.getBoundingClientRect()
      const visibleHeight = Math.min(rect.bottom, innerHeight) - Math.max(0, rect.top)
      const coverage = visibleHeight / Math.max(1, Math.min(innerHeight, rect.height))
      if (active.dataset.scene === 'experience' || active.dataset.scene === 'beyond') {
        intensity = 1 - smooth((coverage - 0.12) / 0.53)
        if (!intensity) {
          active.style.opacity = '1'
          view.canvas.remove()
          return
        }
      }
      active.style.opacity = String(paused ? 1 : smooth(coverage / 0.45))
    }
    const host = fixed ? document.body : local
    if (view.canvas.parentElement !== host) {
      view.canvas.classList.toggle('journey-canvas', fixed)
      host.append(view.canvas)
    }
    if (!inHero && height && leaving >= 1 && paused) {
      view.canvas.hidden = true
      return
    }
    view.canvas.hidden = false
    // Lift the model into the space vacated by each description, then
    // settle below the next one. Use the same path in reverse.
    if (!inHero && height && innerWidth <= 760 && !paused) {
      const chapter = clamp((scrollY - start) / (height * 2)) * 2
      const f = chapter % 1
      const lift = smooth((f - 0.08) / 0.32) * (1 - smooth((f - 0.58) / 0.32))
      art.style.translate = `0 ${-lift * height * 0.32}px`
    } else art.style.removeProperty('translate')
    const first = local.getBoundingClientRect()
    const vw = fixed ? innerWidth : first.width,
      vh = fixed ? innerHeight : first.height
    if (!vw || !vh) return
    if (crossing || (!inHero && height && leaving < 1))
      protectCopy(view.canvas, crossing, fixed ? 0 : first.top, vh)
    else view.canvas.style.removeProperty('mask-image')
    const budget = fixed ? (weak ? 1_050_000 : 2_700_000) : local === hero ? 5_000_000 : pixelBudget
    const ratio = Math.min(devicePixelRatio, fixed ? 1.75 : 3, Math.sqrt(budget / (vw * vh)))
    view.begin(Math.round(vw * ratio), Math.round(vh * ratio))
    if (after && !paused) view.travel(time, mouseX, mouseY, ratio, speed, intensity)
    if (!inHero && (!height || leaving >= 1)) return
    let w = first.width,
      h = first.height
    if (crossing) {
      const dest = art.getBoundingClientRect()
      const targetY = dest.top - stage.getBoundingClientRect().top + anchorMargin
      const f = smooth(t)
      w += (dest.width - w) * f
      h += (dest.height - h) * f
      const left = first.left + (dest.left - first.left) * f
      const mobile = innerWidth <= 760
      // On portrait screens follow the outgoing title, then curl below the
      // incoming project description as the depth planes pass one another.
      const top =
        (first.top + scrollY) * (1 - f) +
        targetY * f -
        (mobile ? innerHeight * 0.36 : innerHeight * 0.042) * Math.sin(Math.PI * smooth((t - 0.08) / 0.73))
      view.viewport(left * ratio, top * ratio, w * ratio, h * ratio)
    } else if (after) {
      view.viewport(first.left * ratio, first.top * ratio, w * ratio, h * ratio)
    }
    const camera = projectCamera(height ? Math.max(1, Math.min(3, 1 + (scrollY - start) / height)) : 1)
    if (inHero) {
      const travel = crossing ? t : !height && !paused ? t : 0
      view.sculpture(
        w * ratio,
        h * ratio,
        {
          time,
          stroke,
          ratio,
          x,
          y: z,
          turn,
          lift,
          scroll: travel,
          opening: paused ? 0 : opening,
          hover: paused ? 0 : hover,
          crystal,
          icon: social,
          paused,
        },
        camera,
      )
      stroke.strength = 0
      if (!crossing || t < 0.61) return
      view.clearDepth()
    }
    const reveal = smooth((t - 0.61) / 0.36) * (1 - smooth(leaving * 1.44))
    if (reveal <= 0) return
    points.update(camera, time)
    view.paint(camera, w * ratio, h * ratio, ratio, time, reveal)
  }

  function paint() {
    if (!quick && !requested) void upgrade()
    const slot = active
    const primary = slot === hero || slot === art
    if (gpu && cloud) {
      if (primary || !slot) canvas.remove()
      try {
        draw3D(gpu, cloud)
        if (primary || !slot) return
      } catch {
        release()
      }
    }
    if (!slot || !visible.has(slot)) {
      canvas.remove()
      return
    }
    const { width: w, height: h } = slot.getBoundingClientRect()
    if (!w || !h) return
    const scene = slot.dataset.scene
    const budget = scene === 'experience' || scene === 'hero' ? 5_000_000 : pixelBudget
    const ratio = Math.min(devicePixelRatio, 3, Math.sqrt(budget / (w * h)))
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio)
    if (canvas.parentElement !== slot) {
      canvas.style.removeProperty('mask-image')
      if (canvas.parentElement?.dataset.renderer === 'canvas') delete canvas.parentElement.dataset.renderer
      slot.append(canvas)
      slot.dataset.renderer = 'canvas'
    }
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    g.setTransform(width / w, 0, 0, height / h, 0, 0)
    g.clearRect(0, 0, w, h)
    if (scene === 'hero') {
      g.fillStyle = '#eefaff'
      for (let i = 1; i < 330; i++) {
        g.globalAlpha = 0.29 + 0.22 * Math.sin(i + time)
        g.fillRect(w * ((i * 0.618) % 1), h * ((i * 0.371 + time * 0.03) % 1), 0.82, 0.82)
      }
      g.globalAlpha = 1
    } else if (scene === 'projects' && !quick) {
      // Canvas issues one fill per grain. Use the compact grid on this path
      // to keep pointer and scrolling responsive without changing density mid-scene.
      cloud ??= createCloud(true)
      const p = 1 + (header - flight.getBoundingClientRect().top) / stage.offsetHeight
      const view = projectCamera(Math.min(3, Math.max(0, p)))
      cloud.update(view, time)
      protectCopy(canvas, false, slot.getBoundingClientRect().top, h)
      cloud.motion.step(view, time, w, h)
      drawCloud(g, cloud, view, w, h)
    } else if (scene === 'experience') {
      experience ??= createExperience(slot)
      experience(g, time, x, z)
    } else if (scene === 'network') {
      network(g, w, h, time, x, z, slot.dataset.skill ?? '', Number(slot.dataset.links))
    } else if (scene === 'letters') {
      letters ??= createLettering()
      letters(g, w, h, time, x, z, slot.dataset.word || 'NS', hover)
    } else {
      terrain(g, w, h, time, x, z, scene === 'beyond', weak)
    }
  }

  function schedule() {
    if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function invalidate() {
    dirty = true
    schedule()
  }
  function tick(now: number) {
    frame = 0
    if (disposed || document.hidden) return
    const animate = !quick && !paused
    inertia?.step(now)
    const dt = Math.max(0, Math.min(60, now - last))
    if (scrollY !== lastY) {
      const target = clamp(Math.abs(scrollY - lastY) / Math.max(1, dt) / 2.3)
      speed += (1 - Math.exp(-dt / 68)) * (target - speed)
      lastY = scrollY
      dirty = true
    } else speed *= Math.exp(-dt / 155)
    const fastScene = active?.dataset.scene === 'experience' || active?.dataset.renderer === 'webgl2'
    const interval = fastScene || inertia?.moving ? 0 : 1000 / 35
    if (dirty || now - last >= interval) {
      if (animate) {
        time += dt / 1000
        const responds = active?.dataset.scene === 'letters'
        const ease = 1 - Math.exp(-dt / (active === hero || responds ? 70 : active === art ? 165 : 340))
        x += (tx - x) * ease
        z += (tz - z) * ease
        const response = 1 - Math.exp(-dt / 115)
        const painting = active === hero ? over && !drag : responds
        hover += ((painting ? brush : 0) - hover) * response
        brush *= Math.exp(-dt / 305)
        if (active === hero) {
          turn += (destTurn - turn) * response
          lift += (destLift - lift) * response
          if (gpu) opening *= Math.exp(-dt / 270)
          const target = Number(hero.dataset.model === 'crystal')
          if (target !== crystal) {
            const step = dt / 1340
            crystal += Math.sign(target - crystal) * Math.min(step, Math.abs(target - crystal))
          }
        }
      }
      last = now
      paint()
      dirty = false
    }
    if (animate && (gpu || visible.size || inertia?.moving)) schedule()
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const slot = entry.target as HTMLElement
        if (entry.isIntersecting && entry.intersectionRatio > 0) visible.add(slot)
        else visible.delete(slot)
      }
      scroll()

      invalidate()
    },
    { threshold: [0, 0.001] },
  )
  const resize = new ResizeObserver(measure)
  resize.observe(document.body)
  const selection = new MutationObserver(invalidate)
  function scroll() {
    // Keep the outgoing surface until the incoming artwork occupies more of the viewport.
    let best: HTMLElement | undefined
    let coverage = -1
    for (const slot of visible) {
      const rect = slot.getBoundingClientRect()
      const amount = Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top)
      if (amount > coverage) {
        best = slot
        coverage = amount
      }
    }
    if (active !== best) {
      if (active && active !== hero) active.style.removeProperty('opacity')
      pointerTime = stroke.strength = 0
      brush = hover = 0
      cloud?.motion.leave()
      active = best
      invalidate()
    }
    if (!quick) {
      const offset = paused ? 0 : clamp(scrollY / intro.offsetHeight)
      hero.style.opacity = String(1 - smooth((offset - 0.03) / 0.36))
      intro.style.setProperty('--travel', String(offset))
      if (!gpu)
        stage.style.setProperty(
          '--reveal',
          String(paused ? 1 : clamp(1 - flight.getBoundingClientRect().top / (innerHeight * 0.67))),
        )
      invalidate()
    }
  }
  function pointer(e: PointerEvent) {
    if (paused || quick) return
    mouseX = e.clientX / innerWidth
    mouseY = e.clientY / innerHeight
    if (!active) return
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.left,
        dy = e.clientY - drag.top
      // Let a vertical touch gesture scroll without tilting the bear first.
      if (e.pointerType === 'touch' && !moved && Math.abs(dy) > Math.abs(dx)) return
      moved ||= Math.hypot(dx, dy) > 4
      destTurn = drag.turn + dx * 0.012
      destLift = Math.max(-1.4, Math.min(1.4, drag.lift + dy * 0.01))
    }
    const bounds = active.getBoundingClientRect()
    if (active === art && cloud) {
      const px = e.clientX - bounds.left,
        py = e.clientY - bounds.top
      if (
        px >= 0 &&
        px <= bounds.width &&
        py >= 0 &&
        py <= bounds.height &&
        !(e.target instanceof Element && e.target.closest('dialog'))
      ) {
        cloud.motion.move(px, py, e.timeStamp)
      } else cloud.motion.leave()
    }
    if (active === hero && (!drag || e.pointerType === 'touch') && crystal < 0.95) {
      const scale = 8.2 / bounds.width
      const px = (e.clientX - bounds.left - bounds.width / 2) * scale
      const py = (bounds.top + bounds.height / 2 - e.clientY) * scale
      const gap = e.timeStamp - pointerTime
      if (stroke.strength === 0) {
        strokeStart = pointerTime
        stroke.ax = stroke.bx
        stroke.ay = stroke.by
      }
      stroke.bx = px
      stroke.by = py
      const distance = Math.hypot(px - stroke.ax, py - stroke.ay)
      if (pointerTime && gap < 220 && distance > 0.001) {
        const speed = distance / (scale * Math.max(5, e.timeStamp - strokeStart))
        const power = Math.min(1, speed / 1.65)
        stroke.radius = Math.min(1.85, (75 + 66 * power) * scale)
        // Integrate input over pointer travel, so a high polling rate doesn't
        // multiply the momentum injected along a single path.
        stroke.strength = (1.65 + 9.1 * power) * Math.min(1, distance / stroke.radius)
      } else stroke.strength = 0
      pointerTime = e.timeStamp
      if (Math.abs(px) > 5.7 || Math.abs(py) > 5.7) pointerTime = 0
    }
    if (
      e.clientX < bounds.left ||
      e.clientX > bounds.right ||
      e.clientY < bounds.top ||
      e.clientY > bounds.bottom
    ) {
      brush = 0
      tx = 0.53
      tz = 0.54
    } else {
      brush = 1
      tx = (e.clientX - bounds.left) / bounds.width
      tz = (e.clientY - bounds.top) / bounds.height
    }
  }
  function startDrag(e: PointerEvent) {
    if (paused || quick || e.button !== 0 || drag) return
    if (e.pointerType === 'touch') {
      pointerTime = stroke.strength = 0
      pointer(e)
    }
    handle.setPointerCapture(e.pointerId)
    moved = false
    drag = { id: e.pointerId, left: e.clientX, top: e.clientY, turn: destTurn, lift: destLift }
  }
  function stopDrag() {
    if (drag) pointerTime = stroke.strength = 0
    drag = undefined
  }
  function transformModel(e: MouseEvent) {
    if (paused || quick || (moved && e.detail)) return
    hero.querySelector<HTMLButtonElement>('.model-dial button:not(.wind)[aria-pressed="false"]')?.click()
  }
  function resetPose() {
    if (paused) {
      crystal = Number(hero.dataset.model === 'crystal')
      lift = turn = 0
    }
    destLift = 0
    destTurn = paused ? 0 : Math.round(turn / (Math.PI * 2)) * Math.PI * 2
    invalidate()
  }
  function enter() {
    over = true
    brush = 1
  }
  function leave() {
    over = false
    pointerTime = stroke.strength = brush = 0
  }
  function abandonInput() {
    leave()
    stopDrag()
    cloud?.motion.leave()
    tx = 0.53
    tz = 0.54
  }
  function pause(e: Event) {
    pointerTime = stroke.strength = 0
    cloud?.motion.leave()
    paused = (e as CustomEvent<boolean>).detail
    if (paused) {
      crystal = Number(hero.dataset.model === 'crystal')
      social = undefined
      opening = hover = brush = 0
    }
    inertia?.dispose()
    inertia = paused || quick ? undefined : scrollMotion(invalidate)
    handle.disabled = paused
    stopDrag()
    scroll()
    invalidate()
  }
  function visibility() {
    abandonInput()
    if (document.hidden) gpu?.rest()
    inertia?.cancel()
    cancelAnimationFrame(frame)
    frame = 0
    if (!document.hidden) invalidate()
  }
  for (const slot of slots) {
    observer.observe(slot)
    resize.observe(slot)
    selection.observe(slot, { attributeFilter: ['data-skill', 'data-links', 'data-word'] })
  }
  const socials = Array.from(document.querySelectorAll<HTMLAnchorElement>('#hero .socials a[target]'))
  function showIcon(e: Event) {
    if (quick || paused) return
    social = (e.currentTarget as HTMLElement).querySelector('svg') ?? undefined
  }
  function hideIcon() {
    social = undefined
  }
  for (const link of socials) {
    link.addEventListener('pointerenter', showIcon)
    link.addEventListener('pointerleave', hideIcon)
    link.addEventListener('focus', showIcon)
    link.addEventListener('blur', hideIcon)
  }
  const model = new MutationObserver(resetPose)
  model.observe(hero, { attributeFilter: ['data-model'] })
  handle.disabled = quick
  handle.addEventListener('pointerdown', startDrag)
  handle.addEventListener('lostpointercapture', stopDrag)
  handle.addEventListener('pointerenter', enter)
  handle.addEventListener('pointerleave', leave)
  handle.addEventListener('click', transformModel)
  window.addEventListener('pointermove', pointer, { passive: true })
  window.addEventListener('blur', abandonInput)
  document.documentElement.addEventListener('pointerleave', abandonInput)
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('pause-scenes', pause)
  document.addEventListener('visibilitychange', visibility)
  if (!quick) inertia = scrollMotion(invalidate)
  measure()
  scroll()
  return () => {
    inertia?.dispose()
    disposed = true
    observer.disconnect()
    resize.disconnect()
    selection.disconnect()
    model.disconnect()
    for (const link of socials) {
      link.removeEventListener('pointerenter', showIcon)
      link.removeEventListener('pointerleave', hideIcon)
      link.removeEventListener('focus', showIcon)
      link.removeEventListener('blur', hideIcon)
    }
    cancelAnimationFrame(frame)
    handle.removeEventListener('pointerdown', startDrag)
    handle.removeEventListener('lostpointercapture', stopDrag)
    handle.removeEventListener('pointerenter', enter)
    handle.removeEventListener('pointerleave', leave)
    handle.removeEventListener('click', transformModel)
    window.removeEventListener('pointermove', pointer)
    window.removeEventListener('blur', abandonInput)
    document.documentElement.removeEventListener('pointerleave', abandonInput)
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('pause-scenes', pause)
    document.removeEventListener('visibilitychange', visibility)
    canvas.remove()
    gpu?.canvas.remove()
    gpu?.dispose()
    hero.closest('section')!.style.removeProperty('--travel')
    stage.style.removeProperty('--reveal')
    art.style.removeProperty('translate')
    for (const slot of slots) {
      delete slot.dataset.renderer
      slot.style.removeProperty('opacity')
    }
  }
}
