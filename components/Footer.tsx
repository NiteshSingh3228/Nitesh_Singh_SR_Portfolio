import { ArrowUp } from 'lucide-react'
import { profile } from '@/lib/portfolio-data'
import { Monogram } from './Elements'

export function Footer() {
  return (
    <footer className="wrap">
      <div className="signature" data-scene="signature" aria-hidden="true">
        <Monogram />
      </div>
      <small>© {new Date().getFullYear()} Nitesh Singh</small>
      <a href={'mailto:' + profile.email}>Email</a>
      <a href={profile.socials.linkedin}>LinkedIn</a>
      <a href="#hero">
        Back to top <ArrowUp size={16} />
      </a>
    </footer>
  )
}
