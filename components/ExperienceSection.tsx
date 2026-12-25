import { Award, ChartNoAxesColumnIncreasing, Cpu, Database, FileText } from 'lucide-react'
import { experiences } from '@/lib/portfolio-data'
import { Contours, TextLink } from './Elements'
import styles from './Showcase.module.css'

const illustrations = {
  prodigy: { Icon: Cpu, model: null },
  '3skill': { Icon: ChartNoAxesColumnIncreasing, model: 'chair' },
  cognifyz: { Icon: Database, model: 'cylinders' },
} as const

const documents = [
  { label: 'Certificate', file: 'certificate', Icon: Award },
  { label: 'Offer Letter', file: 'offer-letter', Icon: FileText },
]

export function ExperienceSection() {
  return (
    <section className={styles.section} id="experience" aria-labelledby="experience-heading">
      <Contours className={styles.contours} />
      <div className={`wrap ${styles.work}`}>
        <div className={styles.heading}>
          <div>
            <p className="eyebrow">Internships</p>
            <h2 id="experience-heading">Work Experience</h2>
          </div>
          <TextLink href="#activity">Campus leadership</TextLink>
        </div>
        <div className={styles.jobs}>
          {experiences.map((job) => {
            const { Icon, model } = illustrations[job.id]
            return (
              <article key={job.id} id={job.id} className={model ? styles[model] : undefined}>
                <div className={styles.meta}>
                  <Icon aria-hidden />
                  <strong>{job.company}</strong>
                  <span>{job.period}</span>
                </div>
                <h3>{job.role}</h3>
                <p>{job.summary ?? job.detail}</p>
                <div className={styles.results}>
                  {job.metrics && (
                    <dl className={styles.metrics}>
                      {job.metrics.map(([score, label]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{score}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {model && <div className={styles.model} data-model={model} aria-hidden />}
                </div>
                {job.links.length > 0 && (
                  <div className={styles.projectLinks}>
                    <span>Project links</span>
                    {job.links.map(([label, href]) => (
                      <TextLink key={label} href={href}>
                        {label}
                      </TextLink>
                    ))}
                  </div>
                )}
                <div className={styles.documents}>
                  {documents.map(({ label, file, Icon }) => (
                    <a
                      key={file}
                      href={`/experience/${job.id}-${file}.pdf`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${label} for ${job.company} (redacted PDF, opens in a new tab)`}
                    >
                      <Icon size={18} aria-hidden />
                      {label}
                    </a>
                  ))}
                </div>
              </article>
            )
          })}
          <div className={styles.stage} data-scene="experience" aria-hidden />
        </div>
      </div>
    </section>
  )
}
