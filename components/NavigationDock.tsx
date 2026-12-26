'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react'
import { navLinks, sectionIndex } from '@/lib/portfolio-data'
import { Monogram } from './Elements'
import { useScene } from './SceneProvider'

const primaryIds = new Set(navLinks.map(([id]) => id))

export function NavigationDock() {
  const [active, setActive] = useState('hero')
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)
  const bar = useRef<HTMLElement>(null)
  const dropdown = useRef<HTMLDivElement>(null)
  const { quick, toggleQuick } = useScene()
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main section[id]'))
    let previous = ''
    function update() {
      bar.current?.toggleAttribute('data-scrolled', scrollY > 22)
      const height = document.documentElement.scrollHeight - innerHeight
      bar.current?.style.setProperty('--progress', String(Math.min(1, scrollY / (height || 1))))
      const threshold = Math.max(100, innerHeight * 0.28)
      const current = sections.findLast((s) => s.getBoundingClientRect().top <= threshold)
      const id = scrollY >= height - 2 ? 'contact' : current?.id || 'hero'
      if (id !== previous) {
        previous = id
        setActive(id)
      }
    }
    const observer = new ResizeObserver(update)
    observer.observe(document.body)
    update()
    window.addEventListener('scroll', update, { passive: true })
    function outside(event: Event) {
      if (!dropdown.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])
  return (
    <header
      ref={bar}
      onKeyDown={(e) => {
        if (!open) return
        if (e.key === 'Escape') {
          setOpen(false)
          menu.current?.focus()
        } else if (e.key === 'Tab' && dropdown.current?.contains(e.target as Node)) {
          // WebKit can skip links in its default tab order. Follow the visible
          // menu items, then let the browser move focus out at either end.
          const links = Array.from(dropdown.current.querySelectorAll<HTMLAnchorElement>('a')).filter(
            (link) => link.getClientRects().length,
          )
          const items = [menu.current, ...links]
          const current = items.findIndex((item) => item === e.target)
          const next = items[current + (e.shiftKey ? -1 : 1)]
          if (next) {
            e.preventDefault()
            next.focus()
          }
        }
      }}
      onClick={(e) => {
        if ((e.target as Element).closest('a')) setOpen(false)
      }}
    >
      <div className="wrap nav-inner">
        <a href="#hero" aria-label="Nitesh Singh home">
          <Monogram />
        </a>
        <div className="primary">
          <nav aria-label="Main">
            {navLinks.map(([id, label]) => (
              <a key={id} aria-current={active === id ? 'location' : undefined} href={'#' + id}>
                {label}
              </a>
            ))}
          </nav>
          <div className="more" ref={dropdown}>
            <button
              type="button"
              className="more-trigger"
              ref={menu}
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls="index"
              data-current={!primaryIds.has(active) && active !== 'resume'}
            >
              <span>
                More <ChevronDown size={18} />
              </span>
              <span className="sr-only">Section index</span>
              {open ? <X /> : <Menu />}
            </button>
            <nav className="index" aria-label="All sections" id="index" hidden={!open}>
              {sectionIndex.map(([id, label]) => (
                <a
                  key={id}
                  href={'#' + id}
                  className={primaryIds.has(id) || id === 'resume' ? 'mobile-section' : undefined}
                  aria-current={active === id ? 'location' : undefined}
                >
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </div>
        <div className="utilities">
          <button className="quick" type="button" role="switch" aria-checked={quick} onClick={toggleQuick}>
            <i />
            Quick View
          </button>
          <a href="#resume" className="cv" aria-current={active === 'resume' ? 'location' : undefined}>
            Résumé <ArrowUpRight />
          </a>
        </div>
      </div>
    </header>
  )
}
