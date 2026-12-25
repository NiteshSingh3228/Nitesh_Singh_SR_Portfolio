import { profile, education, experiences } from '@/lib/portfolio-data'
import { DocumentLinks, Preview } from './Preview'

export function ResumeSection() {
  const item = {
    title: 'Nitesh Singh · Résumé',
    detail: profile.role + ' · ' + profile.location,
    url: profile.resumeUrl,
    image: '/resume-preview.png',
  }
  return (
    <section id="resume" className="chapter wrap split">
      <h2 className="heading">My résumé</h2>
      <div>
        <p className="intro">
          A one-page overview of my education, technical skills, internships and selected projects.
        </p>
        <div className="links">
          <Preview item={item} label="Preview">
            <div className="resume-text">
              <h4>Education</h4>
              {education.map((e) => (
                <p key={e.title}>
                  {e.title} · {e.school} · {e.year} · {e.grade}
                </p>
              ))}
              <h4>Internships in this résumé</h4>
              {experiences
                .filter((e) => e.id !== 'cognifyz')
                .map((e) => (
                  <p key={e.id}>
                    {e.role}, {e.company} · {e.period}. {e.detail}
                  </p>
                ))}
            </div>
          </Preview>
          <DocumentLinks url={item.url} name="Nitesh_Singh.pdf" />
        </div>
      </div>
    </section>
  )
}
