import { HackathonsSection } from './HackathonsSection'
import { TextLink } from './Elements'

export function AchievementsSection() {
  return (
    <>
      <section id="achievements" className="chapter wrap split">
        <h2 className="heading">Course distinctions</h2>
        <div className="awards">
          <div>
            <strong>Top 1%</strong>
            <h3>Psychology of Learning</h3>
            <p>IIT Kharagpur · NPTEL Elite · 100% · 2026</p>
            <TextLink href="/psychology-of-learning.pdf">Certificate excerpt</TextLink>
          </div>
          <div>
            <strong>82%</strong>
            <h3>Conservation Economics</h3>
            <p>IIT Kanpur · NPTEL Elite · 2026</p>
          </div>
        </div>
      </section>
      <HackathonsSection />
    </>
  )
}
