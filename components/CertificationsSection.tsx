'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  Award,
  Brain,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  GalleryHorizontalEnd,
  LayoutGrid,
  Leaf,
  Network,
  Pause,
  Play,
} from 'lucide-react'
import { credentials, experiences, type Credential } from '@/lib/portfolio-data'
import { Preview, DocumentLinks } from './Preview'
import { useScene } from './SceneProvider'

const subjects = {
  Psychology: { icon: Brain, color: '#82f2cb', tilt: 14 },
  'Machine learning': { icon: Network, color: '#a6c8ff', tilt: 25 },
  Economics: { icon: Leaf, color: '#f4cd8d', tilt: 36 },
  Analytics: { icon: ChartColumn, color: '#c7b0ff', tilt: 47 },
}

function CertificateDetails({ item }: { item: Credential }) {
  const internship = experiences.find((role) => role.company === item.issuer)
  return (
    <div className="credential-info">
      <dl>
        <div>
          <dt>Issuer</dt>
          <dd>{item.issuer}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{item.date}</dd>
        </div>
        <div>
          <dt>Subject</dt>
          <dd>{item.subject}</dd>
        </div>
      </dl>
      {internship && <p>{internship.detail}</p>}
    </div>
  )
}

function Certificate({ item, active = true }: { item: Credential; active?: boolean }) {
  const {
    icon: Icon,
    color,
    tilt,
  } = subjects[item.subject as keyof typeof subjects] ?? {
    icon: Award,
    color: 'var(--mint)',
    tilt: 14,
  }
  return (
    <article className="certificate" style={{ '--accent': color } as CSSProperties}>
      <svg className="filigree" viewBox="0 0 200 200" fill="none" stroke="currentColor" aria-hidden>
        {Array.from({ length: 26 }, (_, i) => (
          <ellipse
            key={i}
            cx="100"
            cy="100"
            rx="96"
            ry={32 + tilt / 2}
            transform={`rotate(${i * 7 + tilt} 100 100)`}
          />
        ))}
      </svg>
      <div className="issuer">
        <span>
          <Icon size={24} strokeWidth={1.6} />
        </span>
        <div>
          <strong>{item.issuer}</strong>
          <span>{item.date}</span>
        </div>
      </div>
      <h3>{item.title}</h3>
      <p>{item.detail}</p>
      <div className="certificate-actions">
        <span>{item.subject}</span>
        <div className="links">
          {!active ? (
            <ArrowRight size={20} />
          ) : (
            <>
              {item.image ? (
                <Preview item={{ ...item, detail: [item.issuer, item.date, item.detail].join(' · ') }} />
              ) : (
                !item.url && (
                  <Preview item={item} label="Details">
                    <CertificateDetails item={item} />
                  </Preview>
                )
              )}
              <DocumentLinks url={item.url} />
            </>
          )}
        </div>
      </div>
    </article>
  )
}

type CarouselProps = {
  items: Credential[]
  stopped: boolean
  toggle: () => void
}

function Carousel({ items, stopped, toggle }: CarouselProps) {
  const { quick, paused } = useScene()
  const gallery = useRef<HTMLDivElement>(null)
  const swipe = useRef<number | null>(null)
  const [visible, setVisible] = useState(false)
  const [turn, setTurn] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const count = items.length
  const wrap = (n: number) => ((n % count) + count) % count
  function step(amount: number, manual = true) {
    setAnnouncement(manual ? items[wrap(turn + amount)].title : '')
    setTurn((current) => current + amount)
  }
  const automatic = !quick && !paused && !stopped

  useEffect(() => {
    let inView = false
    const update = () => setVisible(inView && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    })
    observer.observe(gallery.current!)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return (
    <div
      className="gallery"
      ref={gallery}
      data-playing={automatic && visible}
      role="group"
      aria-label="Certificate carousel"
      onKeyDown={(e) => {
        const target = e.target as HTMLElement
        if (target.closest('dialog') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        const direction = e.key === 'ArrowLeft' ? -1 : 1
        if (target.closest('.carousel')) {
          gallery.current?.querySelector<HTMLButtonElement>(direction === 1 ? '.forward' : '.back')?.focus()
        }
        step(direction)
      }}
    >
      <div
        className="carousel"
        data-pair={count === 2}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch' && !(e.target as HTMLElement).closest('dialog,button,a')) {
            swipe.current = e.clientX
          }
        }}
        onPointerCancel={() => {
          swipe.current = null
        }}
        onPointerUp={(e) => {
          if (swipe.current !== null && Math.abs(e.clientX - swipe.current) > 48) {
            step(e.clientX < swipe.current ? 1 : -1)
          }
          swipe.current = null
        }}
      >
        {/* Size the row to the tallest card. Keep one extra slot on each side for seamless wraparound. */}
        {Array.from({ length: Math.max(count, 5) }, (_, slot) => {
          const offset = slot - 2
          const position = turn + offset
          const item = items[wrap(position)]
          return (
            <div
              className="slide"
              key={position}
              data-position={Math.min(2, offset)}
              aria-hidden={offset !== 0}
            >
              <div inert={offset !== 0}>
                <Certificate item={item} active={offset === 0} />
              </div>
              {Math.abs(offset) === 1 && count > 2 && (
                <button
                  className="select-slide"
                  tabIndex={-1}
                  aria-label={'Show ' + item.title}
                  onClick={() => step(offset)}
                />
              )}
            </div>
          )
        })}
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
      <div className="pager">
        <button className="icon back" aria-label="Previous credential" onClick={() => step(-1)}>
          <ChevronLeft />
        </button>
        <div className="markers" aria-hidden>
          {items.map((item, i) => (
            <span key={item.title} data-current={wrap(turn) === i}>
              {wrap(turn) === i && automatic && <i key={turn} onAnimationEnd={() => step(1, false)} />}
            </span>
          ))}
        </div>
        <button className="icon forward" aria-label="Next credential" onClick={() => step(1)}>
          <ChevronRight />
        </button>
        {!quick && !paused && (
          <button
            className="icon playback"
            aria-label={stopped ? 'Play carousel' : 'Pause carousel'}
            title={stopped ? 'Play carousel' : 'Pause carousel'}
            onClick={(event) => {
              // Keep arrow keys routed to the carousel after a pointer click in WebKit.
              event.currentTarget.focus({ preventScroll: true })
              toggle()
            }}
          >
            {stopped ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
          </button>
        )}
      </div>
    </div>
  )
}

export function CertificationsSection() {
  const { quick } = useScene()
  const [grid, setGrid] = useState<boolean>()
  const [stopped, setStopped] = useState(false)
  const [issuer, setIssuer] = useState('')
  const [subject, setSubject] = useState('')
  const items = credentials.filter(
    (c) => (!issuer || issuer === c.issuer) && (!subject || subject === c.subject),
  )
  const showGrid = grid ?? quick
  return (
    <section id="certifications" className="wrap chapter">
      <div className="section-header">
        <h2 className="heading">Certificates &amp; badges</h2>
        <div className="toolbar">
          <select aria-label="Filter by issuer" value={issuer} onChange={(e) => setIssuer(e.target.value)}>
            <option value="">All issuers</option>
            {Array.from(new Set(credentials.map((c) => c.issuer))).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Filter by subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option value="">All subjects</option>
            {Array.from(new Set(credentials.map((c) => c.subject))).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button className="btn sm" onClick={() => setGrid(!showGrid)}>
            {showGrid ? <GalleryHorizontalEnd size={17} /> : <LayoutGrid size={17} />}
            {showGrid ? 'Carousel' : 'Grid'}
          </button>
        </div>
      </div>
      {!items.length ? (
        <p role="status">
          No credentials match both filters.{' '}
          <button
            className="text-link"
            onClick={() => {
              setIssuer('')
              setSubject('')
            }}
          >
            Clear filters
          </button>
        </p>
      ) : showGrid || items.length === 1 ? (
        <div className="cert-grid">
          {items.map((item) => (
            <Certificate key={item.title} item={item} />
          ))}
        </div>
      ) : (
        <Carousel
          key={issuer + '/' + subject}
          items={items}
          stopped={stopped}
          toggle={() => setStopped(!stopped)}
        />
      )}
    </section>
  )
}
