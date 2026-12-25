'use client'

import { useEffect, useRef, useState } from 'react'
import { Bell, FileText, VolumeX } from 'lucide-react'
import { useScene } from './SceneProvider'
import styles from './Showcase.module.css'

const routes = [
  { label: 'Alerts', Icon: Bell, path: 'M395 132H432C487 132 458 60 520 60H554' },
  { label: 'Digests', Icon: FileText, path: 'M395 150H554' },
  { label: 'Muted', Icon: VolumeX, path: 'M395 168H432C487 168 458 240 520 240H554' },
]

function Wire({ path }: { path: string }) {
  return (
    <>
      <path d={path} strokeWidth="2.6" />
      <path className={styles.packet} d={path} pathLength="1" strokeWidth="6" stroke="#edfffa" />
    </>
  )
}

export function RouterDiagram() {
  const svg = useRef<SVGSVGElement>(null)
  const [visible, setVisible] = useState(false)
  const { quick, paused } = useScene()
  useEffect(() => {
    if (quick || !window.IntersectionObserver) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(svg.current!)
    return () => observer.disconnect()
  }, [quick])

  return (
    <svg
      ref={svg}
      viewBox="0 0 750 300"
      className={styles.flow}
      aria-hidden
      data-running={!quick && !paused && visible}
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id="chip-top" x2=".6" y2="1">
          <stop stopColor="#0b4039" />
          <stop offset=".32" stopColor="#117965" />
          <stop offset="1" stopColor="#001615" />
        </linearGradient>
        <linearGradient id="chip-side" x2="1" y2="0">
          <stop stopColor="#146459" />
          <stop offset=".5" stopColor="#031817" />
          <stop offset="1" stopColor="#0b473c" />
        </linearGradient>
        <radialGradient id="chip-light">
          <stop stopColor="#3bffd4" stopOpacity=".55" />
          <stop offset="1" stopColor="#00f9cf" stopOpacity="0" />
        </radialGradient>
        <pattern id="dots" width="28" height="22" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="12" r=".9" fill="currentColor" opacity=".58" stroke="none" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dots)" stroke="none" />
      <g transform="translate(68 150)">
        <path d="M-33 21a39 39 0 1 1 14 13l-22 7Z" strokeWidth="5" fill="#031818" />
        <path
          fill="currentColor"
          stroke="none"
          d="M-20-12q2-8 7-8h3q2 0 3 3l4 9q.6 2-4 6 5 9 14 11l4-5q1-1 4 0l8 4q2 1 0 6-4 8-14 5-13-4-21-14-7-9-6-17Z"
        />
      </g>
      <g className={styles.input}>
        <Wire path="M120 150H226" />
        <path fill="currentColor" d="m232 150-7-4v8Z" />
      </g>
      <g transform="translate(315 139)">
        <ellipse rx="121" ry="94" fill="url(#chip-light)" stroke="none" />
        <ellipse cy="54" rx="96" ry="38" fill="url(#chip-light)" stroke="none" />
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            {[1, 2, 3, 4].map((i) => (
              <path key={i} d={`M${i * 15} ${-50 + i * 8.5}v15`} strokeWidth="3" />
            ))}
          </g>
        ))}
        <path d="M-79 0v26L0 70l79-44V0" fill="url(#chip-side)" strokeWidth="1.6" />
        <path d="M0 45V69" stroke="#278677" />
        <path d="M-79 0 0-45 79 0 0 45Z" fill="url(#chip-top)" stroke="#cffff2" strokeWidth="2.7" />
        <path d="M-43 0v5L0 30 43 5V0" fill="#031615" stroke="#094d42" />
        <path d="M-43 0 0-25 43 0 0 25Z" fill="#041c1b" className={styles.core} />
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            {[1, 2, 3, 4].map((i) => (
              <path key={i} d={`M${i * 15} ${57 - i * 8.5}l5 3v21`} strokeWidth="3" />
            ))}
          </g>
        ))}
      </g>
      {routes.map(({ label, Icon, path }, i) => (
        <g key={label} className={styles.branch} style={{ animationDelay: i * 2.4 + 's' }}>
          <Wire path={path} />
          <g transform={`translate(554 ${60 + 90 * i})`}>
            <rect
              className={styles.output}
              y="-32"
              width="184"
              height="64"
              rx="15"
              stroke="#acede3"
              strokeWidth="1.6"
              fill="#031719"
            />
            <circle r="4.5" fill="currentColor" />
            <Icon x="23" y="-18" width="36" height="36" strokeWidth="1.5" />
            <text x="80" y="8" fontWeight="650" fontSize="22" fill="#f7faf9" stroke="none">
              {label}
            </text>
          </g>
        </g>
      ))}
    </svg>
  )
}
