import { signature, terrain } from './SeismicTerrain'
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
  const flight = document.querySelector<HTMLElement>('.project-flight')!
  const stage = flight.querySelector<HTMLElement>('.stage')!
  const weak = innerWidth < 700 || navigator.hardwareConcurrency <= 4
  // Budget the actual drawing surface so small high-density screens can render at native resolution.
  const pixelBudget = weak ? 2_000_000 : 5_000_000
  let gpu: ReturnType<typeof createView> | undefined
  let cloud: ReturnType<typeof createCloud> | undefined
  let experience: ReturnType<typeof createExperience> | undefined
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
  let lastChapter = -1

  async function upgrade() {
    if (quick || weak || requested || !window.WebGL2RenderingContext) return
    requested = true
    try {
      const webgl = await import('./webgl')
      if (disposed || !cloud) return
      const surface = document.createElement('canvas')
      const gl = surface.getContext('webgl2', { alpha: true, failIfMajorPerformanceCaveat: true })
      if (!gl) return
      gpu = webgl.createView(surface, gl, cloud)
      surface.addEventListener(
        'webglcontextlost',
        () => {
          if (disposed) return
          gpu?.canvas.remove()
          gpu?.dispose()
          gpu = undefined
          invalidate()
        },
        { once: true },
      )
      invalidate()
    } catch {
      /* The CPU projection stays available when WebGL or its chunk fails. */
    }
  }

  function paint(slot: HTMLElement) {
    const { width: w, height: h } = slot.getBoundingClientRect()
    if (!w || !h) return
    const scene = slot.dataset.scene
    // The shared experience surface spans two cards on narrow screens. Most of
    // that area is transparent, but both illustrations need the full pixel ratio.
    const budget = scene === 'experience' ? 5_000_000 : pixelBudget
    const ratio = Math.min(devicePixelRatio, 3, Math.sqrt(budget / (w * h)))
    const width = Math.round(w * ratio)
    const height = Math.round(h * ratio)
    const surface = scene === 'projects' && gpu ? gpu.canvas : canvas
    if (surface.parentElement !== slot) {
      if (canvas.parentElement) delete canvas.parentElement.dataset.renderer
      if (gpu?.canvas.parentElement) delete gpu.canvas.parentElement.dataset.renderer
      canvas.remove()
      gpu?.canvas.remove()
      slot.append(surface)
      slot.dataset.renderer = surface === canvas ? 'canvas' : 'webgl2'
    }
    if (surface === canvas) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      g.setTransform(width / w, 0, 0, height / h, 0, 0)
      g.clearRect(0, 0, w, h)
    }
    if (scene === 'projects') {
      if (!cloud) {
        cloud = createCloud(weak)
        void upgrade()
      }
      const raw =
        (parseFloat(getComputedStyle(stage).top) - flight.getBoundingClientRect().top) / stage.offsetHeight
      const p = Math.max(0, Math.min(3, raw + 1))
      const view = cameraAt(paused ? Math.round(p) : p)
      view.yaw += 0.09 * Math.sin(time * 0.32) + (x - 0.53) * 0.24
      view.pitch += (z - 0.54) * 0.12
      cloud.update(view, time)
      if (gpu) {
        try {
          gpu.paint(view, width, height, ratio)
        } catch {
          gpu.canvas.remove()
          gpu.dispose()
          gpu = undefined
          paint(slot)
        }
      } else drawCloud(g, cloud, view, w, h)
    } else if (scene === 'experience') {
      experience ??= createExperience(slot)
      experience(g, time, x, z)
    } else if (scene === 'signature') {
      const distance = document.documentElement.scrollHeight - scrollY - innerHeight
      signature(g, w, h, quick || paused ? 1 : Math.max(0, Math.min(1, 1 - distance / 108)))
    } else {
      terrain(g, w, h, time, x, z, scene === 'beyond', weak)
    }
  }

  function schedule() {
    if (!frame && !disposed && !document.hidden && visible.size) frame = requestAnimationFrame(tick)
  }
  function invalidate() {
    dirty = true
    schedule()
  }
  function tick(now: number) {
    frame = 0
    if (disposed || document.hidden || !visible.size) return
    const animate = !quick && !paused && active?.dataset.scene !== 'signature'
    const fastScene = active?.dataset.scene === 'experience' || active?.dataset.renderer === 'webgl2'
    const interval = !weak && fastScene ? 16 : 32
    if (dirty || now - last >= interval) {
      if (animate) {
        time += Math.min(0.06, (now - last) / 1000)
        const ease = 1 - Math.exp(-Math.min(60, now - last) / 340)
        x += (tx - x) * ease
        z += (tz - z) * ease
      }
      last = now
      if (active) paint(active)
      dirty = false
    }
    if (animate) schedule()
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const slot = entry.target as HTMLElement
        if (entry.isIntersecting && entry.intersectionRatio > 0) visible.add(slot)
        else visible.delete(slot)
      }
      active = Array.from(visible).at(-1)
      scroll()
      if (!active) {
        cancelAnimationFrame(frame)
        frame = 0
      }
      invalidate()
    },
    { threshold: [0, 0.001] },
  )
  const resize = new ResizeObserver(invalidate)
  function scroll() {
    if (active?.dataset.scene === 'signature' && !quick) invalidate()
    if (!quick && active?.dataset.scene === 'hero') {
      const hero = active
      const offset = Math.min(1, scrollY / innerHeight)
      hero.style.opacity = String(1 - offset)
      const shift = Math.round(offset * innerHeight * 0.1 * devicePixelRatio) / devicePixelRatio
      hero.style.setProperty('--recede', shift + 'px')
    }
    if (active?.dataset.scene === 'projects') {
      const chapter = Math.round(
        (stage.getBoundingClientRect().top - flight.getBoundingClientRect().top) / stage.offsetHeight,
      )
      if (paused && chapter !== lastChapter) invalidate()
      lastChapter = chapter
    }
  }
  function pointer(e: PointerEvent) {
    if (!active || paused || quick) return
    const bounds = active.getBoundingClientRect()
    if (
      e.clientX < bounds.left ||
      e.clientX > bounds.right ||
      e.clientY < bounds.top ||
      e.clientY > bounds.bottom
    ) {
      tx = 0.53
      tz = 0.54
    } else {
      tx = (e.clientX - bounds.left) / bounds.width
      tz = (e.clientY - bounds.top) / bounds.height
    }
  }
  function pause(e: Event) {
    paused = (e as CustomEvent<boolean>).detail
    invalidate()
  }
  function visibility() {
    cancelAnimationFrame(frame)
    frame = 0
    if (!document.hidden) invalidate()
  }
  for (const slot of slots) {
    observer.observe(slot)
    resize.observe(slot)
  }
  window.addEventListener('pointermove', pointer, { passive: true })
  window.addEventListener('resize', invalidate)
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('pause-scenes', pause)
  document.addEventListener('visibilitychange', visibility)
  scroll()
  return () => {
    disposed = true
    observer.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', pointer)
    window.removeEventListener('resize', invalidate)
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('pause-scenes', pause)
    document.removeEventListener('visibilitychange', visibility)
    canvas.remove()
    gpu?.canvas.remove()
    gpu?.dispose()
    for (const slot of slots) {
      delete slot.dataset.renderer
      slot.style.removeProperty('opacity')
      slot.style.removeProperty('--recede')
    }
  }
}
