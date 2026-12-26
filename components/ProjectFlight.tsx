import { projects } from '@/lib/portfolio-data'
import { MotionButton } from './SceneProvider'
import { ArrowDown, Expand } from 'lucide-react'

const chapters = [
  { id: 'seismic', label: 'Damage grades', value: 'Low  ·  Moderate  ·  High' },
  { id: 'calroad', label: 'Road scan', value: 'Cracks  ·  Potholes  ·  Waterlogging' },
  {
    id: 'traffic',
    label: 'SUMO · Baseline → Integrated DQN',
    value: 'Wait 12.03 → 11.57 s   /   Queue 2.36 → 2.26',
  },
]

type Project = (typeof projects)[number]

export function ProjectFlight({ onInspect }: { onInspect: (project: Project) => void }) {
  return (
    <div className="project-flight">
      <div className="flight-controls">
        <a href="#project-list">
          Skip to project list <ArrowDown size={16} />
        </a>
        <small>Illustrative simulation</small>
        <MotionButton />
      </div>
      <div className="stage">
        <div className="stage-inner">
          <div className="flight-art" data-scene="projects" aria-hidden="true" />
        </div>
      </div>
      <div className="chapters">
        {chapters.map(({ id, label, value }, index) => {
          const project = projects.find((item) => item.id === id)!
          return (
            <article key={id} data-chapter={id}>
              <div>
                <small className="project-category">
                  0{index + 1} <i /> {project.category}
                </small>
                <h3>{project.title}</h3>
                <p>{project.work}</p>
                <div className="readout">
                  <small>{label}</small>
                  {value}
                </div>
                <div className="chapter-actions">
                  <a className="text-link" href={'#' + id}>
                    Project details <ArrowDown size={16} />
                  </a>
                  <button
                    type="button"
                    className="inspect"
                    onClick={() => onInspect(project)}
                    aria-label={'Explore ' + project.title}
                    aria-haspopup="dialog"
                  >
                    <span>
                      <Expand size={16} /> Open case study
                    </span>
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
