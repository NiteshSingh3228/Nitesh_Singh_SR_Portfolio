// The ring only needs frames while catching up. Never feed its coordinates to a scene.
export function installCursor() {
  const capable = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)')
  const host = document.createElement('div')
  host.className = 'snow-cursor'
  host.setAttribute('aria-hidden', 'true')
  const dot = document.createElement('span')
  const ring = document.createElement('span')
  host.append(dot, ring)
  const root = document.documentElement
  let x = 0, y = 0, rx = 0, ry = 0, last = 0, frame = 0
  const place = (el: HTMLElement, a: number, b: number) => {
    el.style.transform = `translate3d(${a}px,${b}px,0)`
  }
  function follow(now: number) {
    const ease = 1 - Math.exp(-Math.max(0, now - last) / 38)
    last = now
    rx += (x - rx) * ease
    ry += (y - ry) * ease
    if (Math.hypot(rx - x, ry - y) < 0.08) {
      rx = x
      ry = y
      frame = 0
    } else frame = requestAnimationFrame(follow)
    place(ring, rx, ry)
  }
  function hide() {
    if (!host.isConnected) return
    root.classList.remove('custom-pointer')
    host.remove()
    cancelAnimationFrame(frame)
    frame = 0
  }
  function move(event: PointerEvent) {
    const el = event.target
    if (!capable.matches || event.pointerType !== 'mouse' || !(el instanceof Element) ||
        el.closest('input, textarea, select, [contenteditable], iframe, dialog') ||
        (event.buttons && !getSelection()?.isCollapsed)) return hide()
    x = event.clientX
    y = event.clientY
    if (!host.isConnected) {
      document.body.append(host)
      root.classList.add('custom-pointer')
      rx = x
      ry = y
      place(ring, rx, ry)
    }
    place(dot, x, y)
    host.classList.toggle('over', !!el.closest('a,button,summary,[role="button"],[role="link"]'))
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(follow)
    }
  }
  function press(event: PointerEvent) {
    move(event)
    if (host.isConnected) {
      ring.animate(
        [{ scale: '1' }, { scale: '.76', offset: .32 }, { scale: '1' }],
        { duration: 205, easing: 'ease-out' },
      )
    }
  }
  window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('pointerover', move)
  window.addEventListener('pointerdown', press)
  window.addEventListener('blur', hide)
  window.addEventListener('pointercancel', hide)
  root.addEventListener('pointerleave', hide)
  document.addEventListener('visibilitychange', hide)
  capable.addEventListener('change', hide)
  return () => {
    hide()
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerover', move)
    window.removeEventListener('pointerdown', press)
    window.removeEventListener('blur', hide)
    window.removeEventListener('pointercancel', hide)
    root.removeEventListener('pointerleave', hide)
    document.removeEventListener('visibilitychange', hide)
    capable.removeEventListener('change', hide)
  }
}
