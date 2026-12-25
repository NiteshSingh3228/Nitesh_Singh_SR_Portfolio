'use client'
import { type CSSProperties, useRef, useState } from 'react'
import Image from 'next/image'
import { Download, X, ZoomIn, ZoomOut } from 'lucide-react'
import { TextLink } from './Elements'

type DocumentInfo = { title: string; detail: string; image?: string; url?: string }

export function DocumentLinks({ url, name }: { url?: string; name?: string }) {
  if (!url) return null
  return (
    <div className="links">
      <TextLink href={url}>{url.startsWith('/') ? 'Open PDF' : 'View credential'}</TextLink>
      {url.startsWith('/') && (
        <a className="text-link" href={url} download={name || true} aria-label="Download" title="Download">
          <span>Download</span> <Download size={16} />
        </a>
      )}
    </div>
  )
}

export function Preview({
  item,
  label = 'Preview',
  children,
}: {
  item: DocumentInfo
  label?: string
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(100)
  const [open, setOpen] = useState(false)
  const [missing, setMissing] = useState(false)
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className="btn sm"
        aria-label={label + ' ' + item.title}
        onClick={() => {
          setOpen(true)
          ref.current?.showModal()
        }}
      >
        {label}
        <ZoomIn size={16} />
      </button>
      <dialog
        aria-label={item.title}
        ref={ref}
        onClose={() => {
          setOpen(false)
          setZoom(100)
          trigger.current?.focus()
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Tab') return
          const controls = e.currentTarget.querySelectorAll<HTMLElement>(
            'a,button:not(:disabled),[tabindex="0"]',
          )
          const first = controls[0],
            last = controls[controls.length - 1]
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
          }
        }}
      >
        <div className="preview-controls">
          <button
            type="button"
            className="icon"
            aria-label="Close preview"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
          <button
            type="button"
            className="icon"
            aria-label="Zoom out"
            disabled={zoom <= 75}
            onClick={() => setZoom(zoom - 25)}
          >
            <ZoomOut />
          </button>
          <output>{zoom}%</output>
          <button
            type="button"
            className="icon"
            aria-label="Zoom in"
            disabled={zoom >= 250}
            onClick={() => setZoom(zoom + 25)}
          >
            <ZoomIn />
          </button>
          <DocumentLinks url={item.url} />
        </div>
        <div className="preview-scroll" tabIndex={0} aria-label="Document preview">
          {open && (
            <div
              className="sheet"
              style={{ width: zoom + '%', '--preview-scale': zoom / 100 } as CSSProperties}
            >
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
              {item.image && !missing && (
                <Image
                  width={item.image.includes('resume') ? 1191 : 1360}
                  height={item.image.includes('resume') ? 1685 : 619}
                  unoptimized
                  src={item.image}
                  alt={item.title + ' document'}
                  onError={() => setMissing(true)}
                />
              )}
              {missing && <p>Image unavailable. Use the PDF link above.</p>}
              {children}
            </div>
          )}
        </div>
      </dialog>
    </>
  )
}
