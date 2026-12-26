'use client'

import { useState } from 'react'
import { RotateCcw, Search } from 'lucide-react'
import { experiences, projects, skillEvidence, skillGroups } from '@/lib/portfolio-data'
import { TextLink } from './Elements'

const examples = [
  ...projects,
  ...experiences.map((e) => ({ id: e.id, title: e.company })),
  { id: 'github', title: 'GitHub repositories' },
]

export function SkillsSection() {
  const [group, setGroup] = useState('All')
  const [search, setSearch] = useState('')
  const [choice, setChoice] = useState('')
  const term = search.toLowerCase().trim()
  const filtered = skillGroups
    .filter((g) => group === 'All' || g.name === group)
    .map((g) => ({ ...g, skills: g.skills.filter((s) => (g.name + ' ' + s).toLowerCase().includes(term)) }))
    .filter((g) => g.skills.length)
  const skills = filtered.flatMap((g) => g.skills)
  const selected = skills.includes(choice) ? choice : skills[0]
  const linked = examples.filter((item) => skillEvidence[item.id]?.includes(selected))
  return (
    <section id="skills" className="wrap chapter">
      <div className="section-header">
        <h2 className="heading">Skills in practice</h2>
        <div className="toolbar">
          <label className="search">
            <Search size={17} />
            <input
              type="search"
              aria-label="Search skills"
              placeholder="Search skills"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setChoice('')
              }}
            />
          </label>
          <select
            aria-label="Skill group"
            value={group}
            onChange={(e) => {
              setGroup(e.target.value)
              setChoice('')
            }}
          >
            {['All', ...skillGroups.map((g) => g.name)].map((name) => (
              <option value={name} key={name}>
                {name === 'All' ? 'All groups' : name}
              </option>
            ))}
          </select>
          <button
            className="btn sm"
            onClick={() => {
              setChoice('')
              setSearch('')
              setGroup('All')
            }}
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
      </div>
      <div className="skill-grid">
        <ul className="skill-list" aria-label="Skills by group">
          {filtered.map(({ name, skills }) => (
            <li key={name}>
              <small>{name}</small>
              <div className="tags" role="group" aria-label={name}>
                {skills.map((skill) => (
                  <button key={skill} aria-pressed={selected === skill} onClick={() => setChoice(skill)}>
                    {skill}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <aside aria-live="polite">
          <div data-scene="network" data-skill={selected} data-links={linked.length} aria-hidden />
          {selected ? (
            <>
              <small>Selected skill</small>
              <h3>{selected}</h3>
              {linked.length ? (
                <>
                  {linked.map((item) => (
                    <TextLink key={item.id} href={'#' + item.id}>
                      {item.title}
                    </TextLink>
                  ))}
                </>
              ) : (
                <>
                  <p>I’m developing this skill through coursework and practice.</p>
                  <TextLink href="#education">Education</TextLink>
                </>
              )}
            </>
          ) : (
            <p>No matching skills. Try another search or reset the filters.</p>
          )}
        </aside>
      </div>
    </section>
  )
}
