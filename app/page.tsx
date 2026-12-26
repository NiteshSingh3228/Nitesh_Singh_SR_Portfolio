import { NavigationDock } from '@/components/NavigationDock'
import { HeroSection } from '@/components/HeroSection'
import { AboutSection } from '@/components/AboutSection'
import { EducationSection } from '@/components/EducationSection'
import { SkillsSection } from '@/components/SkillsSection'
import { ProjectsSection } from '@/components/ProjectsSection'
import { ExperienceSection } from '@/components/ExperienceSection'
import { CertificationsSection } from '@/components/CertificationsSection'
import { AchievementsSection } from '@/components/AchievementsSection'
import { ActivitySection } from '@/components/ActivitySection'
import { ContactSection } from '@/components/ContactSection'
import { Footer } from '@/components/Footer'
import { SceneProvider } from '@/components/SceneProvider'
import { GitHubSection } from '@/components/GitHubSection'
import { ResumeSection } from '@/components/ResumeSection'

export default function Page() {
  return (
    <SceneProvider>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <NavigationDock />
      <main id="main">
        <HeroSection />
        <ProjectsSection />
        <AboutSection />
        <EducationSection />
        <SkillsSection />
        <ExperienceSection />
        <CertificationsSection />
        <AchievementsSection />
        <GitHubSection />
        <ActivitySection />
        <ResumeSection />
        <ContactSection />
      </main>
      <Footer />
    </SceneProvider>
  )
}
