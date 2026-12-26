// Animate the real document offset, preserving the browser's positioning of
// sticky elements, links, focus and history. Touch and pinch zoom stay native.
export function scrollMotion(wake: () => void) {
  let moving = false,
    target = 0,
    position = 0,
    velocity = 0,
    last = 0,
    written = 0
  let frequency = 18
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function cancel() {
    moving = false
    velocity = 0
  }
  function outside() {
    if (moving && Math.abs(scrollY - written) > 1) cancel()
  }
  function wheel(e: WheelEvent) {
    if (
      reduced.matches ||
      e.defaultPrevented ||
      !e.cancelable ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      !e.deltaY ||
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
      document.querySelector('dialog[open]')
    )
      return
    for (const node of e.composedPath()) {
      if (node === document.body) break
      if (!(node instanceof HTMLElement)) continue
      if (node.matches('textarea,select,input,[contenteditable=true],.index')) return
      if (node.scrollHeight > node.clientHeight && /scroll|auto/.test(getComputedStyle(node).overflowY))
        return
    }
    const limit = Math.max(0, document.documentElement.scrollHeight - innerHeight)
    const delta = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1)
    outside()
    if (!moving) {
      if ((scrollY <= 0 && delta < 0) || (scrollY >= limit && delta > 0)) return
      position = written = target = scrollY
      last = performance.now()
    }
    e.preventDefault()
    const precise = e.deltaMode === 0 && Math.abs(delta) < 50
    frequency = precise ? 32 : 18
    if (delta * velocity < 0) {
      velocity *= 0.18
      target = position
    }
    target = Math.max(0, Math.min(limit, target + delta))
    moving = true
    wake()
  }
  const interrupts = ['pointerdown', 'touchstart', 'keydown', 'hashchange', 'resize', 'pagehide']
  window.addEventListener('wheel', wheel, { passive: false })
  window.addEventListener('scroll', outside, { passive: true })
  for (const name of interrupts) window.addEventListener(name, cancel, { passive: true })
  return {
    get moving() {
      return moving
    },
    cancel,
    step(now: number) {
      if (!moving) return
      outside()
      if (!moving) return
      // Exact solution of a critically damped spring for this frame duration.
      const dt = Math.max(0, Math.min(0.08, (now - last) / 1000))
      last = now
      const gap = position - target
      const c = velocity + frequency * gap
      const decay = Math.exp(-frequency * dt)
      position = target + (gap + c * dt) * decay
      velocity = (velocity - frequency * c * dt) * decay
      if (Math.abs(position - target) < 0.35 && Math.abs(velocity) < 7) {
        position = target
        cancel()
      }
      written = Math.round(position)
      window.scrollTo({ top: written, behavior: 'instant' })
    },
    dispose() {
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('scroll', outside)
      for (const name of interrupts) window.removeEventListener(name, cancel)
    },
  }
}
