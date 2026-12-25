import { CodeXml, Laptop, SquareTerminal } from 'lucide-react'
import { hackathons } from '@/lib/portfolio-data'
import { Contours, TextLink } from './Elements'
import { RouterDiagram } from './RouterDiagram'
import styles from './Showcase.module.css'

function LaptopArt() {
  return (
    <svg
      aria-hidden
      className={styles.laptop}
      viewBox="0 0 320 190"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <radialGradient id="floor-fade">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="laptop-floor">
          <ellipse cx="160" cy="136" rx="159" ry="55" fill="url(#floor-fade)" />
        </mask>
        <linearGradient id="laptop-shell" x2="1" y2="1">
          <stop stopColor="#107c69" />
          <stop offset="1" stopColor="#021414" />
        </linearGradient>
      </defs>
      <g mask="url(#laptop-floor)" opacity=".7" strokeWidth=".7">
        {Array.from({ length: 22 }, (_, i) => (
          <path key={i} d={`M${i * 22 - 230} 68l340 136m-340 0 340-136`} />
        ))}
      </g>
      <g strokeWidth="1.6">
        <path fill="#021716" d="M76 127v10l103 36 72-36v-10" />
        <path fill="url(#laptop-shell)" d="m76 127 69-34 106 34-72 36Z" />
        <g transform="matrix(1 .33 -1 .49 145 100)" fill="#021716" strokeWidth="1">
          {Array.from({ length: 4 }, (_, i) => (
            <g key={i}>
              {Array.from({ length: 9 }, (_, j) => (
                <rect key={j} x={j * 10} y={i * 10} width="9" height="9" rx="1" />
              ))}
            </g>
          ))}
          <rect x="28" y="44" width="34" height="16" rx="1" />
        </g>
        <g transform="matrix(1 .32 -.23 1 165 7)">
          <rect width="107" height="86" rx="5" fill="url(#laptop-shell)" stroke="#d1fff7" strokeWidth="2" />
          <rect x="5" y="6" width="97" height="74" fill="#021617" rx="2" />
          <path d="M52 3h4" />
          <path d="m42 34-11 10 11 9m23-19 11 10-11 9M58 30 49 57" strokeWidth="3" />
        </g>
      </g>
    </svg>
  )
}

const events = {
  router: { Icon: SquareTerminal, Art: RouterDiagram },
  india: { Icon: CodeXml, Art: null },
  xebia: { Icon: Laptop, Art: LaptopArt },
}

export function HackathonsSection() {
  return (
    <section id="hackathons" className={styles.section} aria-labelledby="hackathons-heading">
      <Contours className={styles.contours} />
      <div className={`wrap ${styles.competitions}`}>
        <div className={styles.heading}>
          <div>
            <p className="eyebrow">Competitions</p>
            <h2 id="hackathons-heading">Hackathons</h2>
          </div>
        </div>
        <div className={styles.events}>
          {hackathons.map((event) => {
            const { Icon, Art } = events[event.kind]
            return (
              <article key={event.title} className={styles[event.kind]}>
                <div>
                  <div className={styles.meta}>
                    <Icon aria-hidden />
                    <span>{event.date}</span>
                  </div>
                  <h3>{event.title}</h3>
                  <p>{event.detail}</p>
                  {event.rank && (
                    <div className={styles.rank}>
                      Rank <strong>{event.rank}</strong> of {event.entries}
                    </div>
                  )}
                  {event.links.length > 0 && (
                    <div className={styles.links}>
                      {event.links.map(([name, href]) => (
                        <TextLink key={name} href={href}>
                          {name}
                        </TextLink>
                      ))}
                    </div>
                  )}
                </div>
                {Art && <Art />}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
