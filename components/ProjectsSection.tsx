'use client'
import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { projects } from '@/lib/portfolio-data'
import { TextLink } from './Elements'
import { ProjectFlight } from './ProjectFlight'

function Checkout() {
  const [qty, setQty] = useState(2)
  return (
    <div className="checkout">
      <small>Illustrative checkout</small>
      <span>Notebook · ₹40 each</span>
      <button className="icon" aria-label="Remove notebook" disabled={!qty} onClick={() => setQty(qty - 1)}>
        <Minus />
      </button>
      {qty}
      <button className="icon" aria-label="Add notebook" onClick={() => setQty(qty + 1)}>
        <Plus />
      </button>
      <output>Receipt total ₹{qty * 40}</output>
    </div>
  )
}

export function ProjectsSection() {
  useEffect(() => {
    function reveal() {
      const detail = document.getElementById(location.hash.slice(1))
      if (detail instanceof HTMLDetailsElement) {
        detail.open = true
        detail.scrollIntoView()
      }
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    return () => window.removeEventListener('hashchange', reveal)
  }, [])
  return (
    <section className="chapter wrap" id="projects">
      <h2 className="heading">Featured projects</h2>
      <ProjectFlight />
      <div id="project-list" tabIndex={-1}>
        <h3 className="project-list-title">All projects</h3>
        {projects.map((project) => (
          <details key={project.id} id={project.id}>
            <summary>
              <h3>{project.title}</h3>
              <span>{project.category}</span>
              <Plus />
            </summary>
            <div className="case">
              <div>
                <h4>{project.question}</h4>
                <p>{project.work}</p>
                <div className="tags">
                  {project.tools.map((tool) => (
                    <span key={tool}>{tool}</span>
                  ))}
                </div>
                <div className="links">
                  <TextLink href={project.link}>
                    {project.id === 'forecast' ? 'Supporting work' : 'GitHub'}
                  </TextLink>
                  {project.demo && <TextLink href={project.demo}>Live demo</TextLink>}
                </div>
                {project.note && <p>{project.note}</p>}
              </div>
              <div>
                {[
                  ['Approach', project.approach],
                  ['Evaluation', project.result],
                  ['Limitations', project.limit],
                ].map(([title, text]) => (
                  <div key={title}>
                    <small>{title}</small>
                    <p>{text}</p>
                  </div>
                ))}
              </div>
              {project.id === 'billing' && <Checkout />}
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
