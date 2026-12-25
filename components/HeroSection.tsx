import { Activity, ArrowDown, ArrowDownRight, FileText, MapPin } from 'lucide-react'
import { profile } from '@/lib/portfolio-data'
import { Socials } from './Elements'
import { MotionButton } from './SceneProvider'

export function HeroSection() {
  return (
    <section id="hero">
      <div className="terrain" data-scene="hero" aria-hidden="true" />
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <p className="hero-meta">
            <span className="status-dot" />
            Open to collaboration
            <span className="divider" />
            <span>
              <MapPin size={15} />
              {profile.location}
            </span>
          </p>
          <h1>
            {profile.name}
            <span>.</span>
          </h1>
          <p className="role">{profile.role}</p>
          <p className="lede">{profile.tagline}</p>
          <div className="actions">
            <a className="btn filled" href="#projects">
              Explore projects <ArrowDownRight size={19} />
            </a>
            <a className="btn" href="#resume">
              <FileText size={17} /> Résumé
            </a>
          </div>
          <Socials />
        </div>
        <div className="scene-bar">
          <a href="#about">
            <ArrowDown size={17} />
            Scroll to explore
          </a>
          <div>
            <Activity size={19} />
            Seismic terrain
            <MotionButton />
          </div>
        </div>
      </div>
    </section>
  )
}
