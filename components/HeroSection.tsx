import { ArrowDown, ArrowDownRight, ArrowUpRight, MapPin } from 'lucide-react'
import { profile } from '@/lib/portfolio-data'
import { Sculpture } from './Sculpture'
import { Socials } from './Elements'
import { MotionButton } from './SceneProvider'

export function HeroSection() {
  return (
    <section id="hero">
      <div className="glacier" aria-hidden />
      <Sculpture />
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <p className="hero-meta">
            <span className="status-dot" />
            Open to collaboration
          </p>
          <h1>
            {profile.name}
            <span>.</span>
          </h1>
          <p className="role">{profile.role}</p>
          <p className="lede">{profile.tagline}</p>
          <div className="actions">
            <a className="btn filled" href="#projects">
              Explore projects <ArrowDownRight />
            </a>
            <a className="reach" href="#contact">
              Get in touch <ArrowUpRight size={18} />
            </a>
          </div>
        </div>
        <div className="scene-bar">
          <a href="#projects" className="descend">
            <ArrowDown size={18} />
            Scroll to explore
          </a>
          <div className="location">
            <MapPin size={15} />
            {profile.location}
          </div>
          <div className="hero-links">
            <Socials iconsOnly />
            <MotionButton />
          </div>
        </div>
      </div>
    </section>
  )
}
