import { ArrowUpRight } from 'lucide-react'
import { profile } from '@/lib/portfolio-data'

export function Monogram() {
  return (
    <svg
      className="mark"
      aria-hidden
      viewBox="0 0 55 33"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M3 29 9 4l13 25 6-25 M52 6c-5-4-17-4-19 3-2 8 16 6 14 14-2 7-14 9-20 3" />
    </svg>
  )
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  const external = !href.startsWith('#')
  return (
    <a
      className="text-link"
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
    >
      {children}
      <ArrowUpRight size={15} aria-hidden />
    </a>
  )
}

export function Socials({ iconsOnly = false }: { iconsOnly?: boolean }) {
  const label = iconsOnly ? 'sr-only' : undefined
  return (
    <div className="socials">
      <a href={profile.socials.github} target="_blank" rel="noreferrer">
        <svg aria-hidden viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 .8a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.55v-2.14c-3.21.7-3.9-1.36-3.9-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.69 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.3-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.79 1.07.79 2.15v3.13c0 .31.21.66.79.55A11.5 11.5 0 0 0 12 .8Z" />
        </svg>
        <span className={label}>GitHub</span>
      </a>
      <a href={profile.socials.linkedin} target="_blank" rel="noreferrer">
        <svg aria-hidden viewBox="0 0 24 24" fill="currentColor">
          <path
            d="M2 2h20v20H2V2Zm3 7v10h3V9H5Zm1.5-4.8a1.76 1.76 0 1 0 0 3.52 1.76 1.76 0 0 0 0-3.52ZM10 9v10h3v-5.2c0-2.7 3.1-2.9 3.1-.1V19H19v-6c0-4.8-4.9-4.9-6-2.9V9h-3Z"
            fillRule="evenodd"
          />
        </svg>
        <span className={label}>LinkedIn</span>
      </a>
      <a href={profile.socials.instagram} target="_blank" rel="noreferrer">
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="2" width="20" height="20" rx="6" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="17.75" cy="6.25" r="1.25" fill="currentColor" stroke="none" />
        </svg>
        <span className={label}>Instagram</span>
      </a>
      <a href="#contact">
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="m3 6 9 7 9-7" />
        </svg>
        <span className={label}>Contact</span>
      </a>
    </div>
  )
}

export function Contours({ className }: { className: string }) {
  return (
    <svg className={className} aria-hidden viewBox="0 0 690 360" stroke="currentColor" fill="none">
      {Array.from({ length: 16 }, (_, index) => (
        <path
          key={index}
          transform={`translate(${index * 26} ${index * 19})`}
          d="M-12 198C85 172 92 107 168 124S217 72 277 60S318 21 379 14S443-32 510-20S583-54 613-87S681-110 716-119"
        />
      ))}
    </svg>
  )
}
