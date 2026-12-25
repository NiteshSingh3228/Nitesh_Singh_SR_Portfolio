import { credentials, repo } from '@/lib/portfolio-data'
import { TextLink } from './Elements'
import { MotionButton } from './SceneProvider'

export function ActivitySection() {
  const badge = credentials.find((c) => c.issuer === 'Microsoft')
  return (
    <>
      <section className="wrap chapter split" id="activity">
        <h2 className="heading">Campus life</h2>
        <div className="rows">
          <article>
            <small>Jul 2026 · Campus Ambassador</small>
            <h3>E-Cell, IIT Bombay</h3>
            <p>
              I helped bring entrepreneurship events and startup initiatives to students on campus. I also
              take part in technical and cultural events at The NorthCap University.
            </p>
          </article>
          <article>
            <h3>GirlScript Summer of Code</h3>
            <p>My GitHub includes a fork of EaseMotion CSS from this open-source program.</p>
            <TextLink href={repo('EaseMotion-css_GSSoc26')}>View fork</TextLink>
          </article>
          <article>
            <h3>Microsoft AI Skills Fest</h3>
            <p>I participated in Microsoft’s AI learning event.</p>
            {badge?.url && <TextLink href={badge.url}>Participation badge</TextLink>}
          </article>
          <article>
            <h3>NASA outreach</h3>
            <p>I signed up for a commemorative boarding pass for the Nancy Grace Roman Space Telescope.</p>
          </article>
        </div>
      </section>
      <section id="beyond">
        <div className="terrain" data-scene="beyond" aria-hidden="true" />
        <div className="wrap">
          <h2 className="heading">Away from the screen</h2>
          <p className="intro">
            I like travelling, especially when I can spend time in nature. I play badminton, watch horror
            and mystery films, and I’m learning Italian.
          </p>
          <MotionButton />
        </div>
      </section>
    </>
  )
}
