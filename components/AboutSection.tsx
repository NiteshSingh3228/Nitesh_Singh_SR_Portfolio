'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Clapperboard, GraduationCap, Layers } from 'lucide-react'
import { degree, experiences, profile, projects } from '@/lib/portfolio-data'
import { Socials } from './Elements'

function Portrait() {
  const [missing, setMissing] = useState(false)
  return (
    <div className="profile-column">
      <div className="profile-frame">
        <div className="portrait">
          {missing ? (
            <span>NS</span>
          ) : (
            <>
              {/* Scale the frame with the original 511 × 640 portrait. */}
              <svg width="0" height="0" aria-hidden>
                <defs>
                  <clipPath id="portrait-frame" clipPathUnits="objectBoundingBox">
                    <path
                      transform="scale(0.001956947 0.0015625)"
                      d="M0 463 Q10 452 30 443 L110 404 Q133 394 149 383 L157 370
                        Q148 346 173 329 Q158 309 159 286 Q150 286 145 281 L132 264
                        Q127 256 131 237 Q132 225 144 222 L139 204 L135 191 L130 171
                        Q122 152 132 131 L138 111 Q141 102 161 92 Q174 80 209 67
                        Q257 60 276 62 Q306 68 334 84 Q352 102 356 121 Q360 135 351 170
                        L345 215 Q357 207 364 226 L364 239 Q360 248 348 265 L344 276
                        Q340 280 333 279 L325 312 Q321 328 325 334 Q338 343 339 363
                        Q351 366 357 374 L375 395 L448 428 Q486 442 511 456 V640 H0Z"
                    />
                  </clipPath>
                </defs>
              </svg>
              <Image
                src="/portrait.png"
                alt={profile.name}
                loading="eager"
                unoptimized
                width={511}
                height={640}
                onError={() => setMissing(true)}
              />
            </>
          )}
        </div>
        <a className="profile-status" href="#contact">
          <span className="status-dot" aria-hidden /> Open to internships
        </a>
      </div>
      <Socials iconsOnly />
    </div>
  )
}

function Shuttlecock() {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m5 19 8 8a5.66 5.66 0 0 1-8-8ZM5 19 14 3q5-2 6 3 6 0 6 6 5 1 3 6l-16 9M9 22 20 6m-9 17 15-11" />
    </svg>
  )
}

function Mountains() {
  return (
    <svg
      viewBox="0 0 36 32"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M1.5 26 9 15l5 6L23 6l11.5 20H1.5ZM14 21l-3 5" />
    </svg>
  )
}

function Colosseum() {
  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M2 29h32l-2-13q-4-2-10-2V3C10 3 5 8 5 12Zm2-9q13-6 29 1M5 14q6-5 17-5M10 11V8m5 2V7m4 2V6M9 18v-3m6 2v-4m4 4v-4M6 29v-4a2 2 0 0 1 4 0v4m4 0v-5a2 2 0 0 1 4 0v5m4 0v-5a2 2 0 0 1 4 0v5m4 0v-5" />
    </svg>
  )
}

const interests = [
  { label: 'Badminton', Icon: Shuttlecock },
  { label: 'Nature', Icon: Mountains },
  { label: 'Movies', Icon: Clapperboard },
  { label: 'Learning Italian', Icon: Colosseum },
]

export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title">
      <svg className="about-contours" aria-hidden viewBox="0 0 290 610" fill="none" stroke="currentColor">
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            transform={`translate(${i * 19} ${i * 8})`}
            d="M320 -12C171 -4 242 59 142 73S74 112 34 157C-34 234 146 239 117 327S209 422 235 481Q259 549 309 566"
          />
        ))}
      </svg>
      <div className="wrap about-inner">
        <div className="about-layout">
          <Portrait />
          <div className="bio">
            <p className="eyebrow">About me</p>
            <h2 id="about-title">Beyond the Code</h2>
            <p>
              I’m <strong>{profile.name}</strong>, a third-year Computer Science student at{' '}
              <span>{degree.university}</span> in Gurugram.
            </p>
            <p>
              I build machine learning tools to assess earthquake damage, spot road defects and improve
              traffic flow in simulations.
            </p>
          </div>
          <div className="about-details">
            <div className="about-cards">
              <a href="#education">
                <h3>
                  <GraduationCap />
                  Education
                </h3>
                <strong>B.Tech in Computer Science</strong>
                <span>{degree.university}</span>
              </a>
              <div>
                <h3>
                  <Layers />
                  Current focus
                </h3>
                <strong>Data engineering</strong>
                <strong>Model evaluation</strong>
              </div>
            </div>
            <h3 className="interests-heading">Outside of tech</h3>
            <ul className="interests">
              {interests.map(({ label, Icon }) => (
                <li key={label}>
                  <Icon aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <dl className="stats">
          <div>
            <dt>Selected projects</dt>
            <dd>{projects.length}</dd>
          </div>
          <div>
            <dt>Internships</dt>
            <dd>{experiences.length}</dd>
          </div>
          <div>
            <dt>
              CGPA<span className="sr-only"> through year two</span>
            </dt>
            <dd>
              {degree.cgpa}
              <span className="sr-only"> out of 10</span>
            </dd>
          </div>
          <div>
            <dt>Expected graduation</dt>
            <dd>{degree.graduation}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
