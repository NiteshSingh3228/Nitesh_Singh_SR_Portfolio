'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { BookOpen, GraduationCap, School } from 'lucide-react'
import { degree, degreePeriod, education } from '@/lib/portfolio-data'
import { Contours } from './Elements'
import { useScene } from './SceneProvider'
import styles from './EducationSection.module.css'

const [university, ...schools] = education

// Keep the selectable final grade in the layout. Only the temporary counter changes.
function Score({ value }: { value: string }) {
  return (
    <strong className={styles.score}>
      <span>{value}</span>
      <span aria-hidden="true" />
    </strong>
  )
}

function countUp(score: HTMLElement) {
  const counter = score.lastElementChild
  const parts = /^(\d+(?:\.(\d+))?)(.*)$/.exec(score.firstElementChild?.textContent ?? '')
  if (!counter || !parts) return
  const [, digits, decimals = '', suffix] = parts
  const numeric = Number(digits)
  const start = performance.now()
  const timer = window.setInterval(() => {
    const progress = Math.min(1, (performance.now() - start) / 720)
    if (progress === 1) {
      finish()
      return
    }
    counter.textContent = (numeric * (1 - (1 - progress) ** 3)).toFixed(decimals.length) + suffix
  }, 32)
  function finish() {
    window.clearInterval(timer)
    if (counter) counter.textContent = ''
  }
  return finish
}

export function EducationSection() {
  const section = useRef<HTMLElement>(null)
  const { quick, paused } = useScene()

  useEffect(() => {
    if (quick || paused || !('IntersectionObserver' in window)) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    const stop: (() => void)[] = []
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        if (!(target instanceof HTMLElement)) continue
        target.dataset.entered = 'true'
        const finish = countUp(target)
        if (finish) stop.push(finish)
      }
    })
    section.current!.querySelectorAll(`.${styles.score}`).forEach((element) => {
      if (!element.hasAttribute('data-entered')) observer.observe(element)
    })
    function cancel() {
      observer.disconnect()
      stop.forEach((finish) => finish())
    }
    reduced.addEventListener('change', cancel)
    return () => {
      reduced.removeEventListener('change', cancel)
      cancel()
    }
  }, [quick, paused])

  return (
    <section ref={section} className={styles.education} id="education" aria-labelledby="education-heading">
      <Contours className={styles.contours} />
      <div className={`wrap ${styles.container}`}>
        <div className={styles.heading}>
          <p className="eyebrow">Education</p>
          <h2 id="education-heading">Academic Journey</h2>
        </div>
        <article className={styles.feature}>
          <div className={styles.copy}>
            <div className={styles.meta}>
              <GraduationCap aria-hidden />
              <span>{degreePeriod}</span>
              <span className={styles.badge}>{degree.status}</span>
            </div>
            <h3>{university.title}</h3>
            <p className={styles.institution}>{university.school}</p>
            <p className={styles.expected}>Expected graduation · {degree.graduation}</p>
            <div className={styles.result}>
              <Score value={university.grade} />
              <span>{university.note}</span>
            </div>
          </div>
          <picture>
            <source type="image/webp" media="(max-width: 480px) and (max-resolution: 2dppx)"
              srcSet="/images/education/campus-960.webp" />
            <source type="image/webp" srcSet="/images/education/campus-1774.webp" />
            <Image
              className={styles.campus}
              src="/images/education/ncu-architecture.png"
              alt=""
              width={1774}
              height={887}
              unoptimized
            />
          </picture>
        </article>
        <div className={styles.schools}>
          {schools.map((school, index) => {
            const Icon = index === 0 ? BookOpen : School
            return (
              <article key={school.title}>
                <div className={styles.meta}>
                  <Icon aria-hidden />
                  <span>{school.year}</span>
                  <span className={styles.badge}>{school.note}</span>
                </div>
                <h3>{school.title}</h3>
                <p>{school.school}</p>
                <Score value={school.grade} />
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
