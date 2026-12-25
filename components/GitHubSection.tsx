import { ArrowUpRight, GitFork } from 'lucide-react'
import { profile, projects, repo } from '@/lib/portfolio-data'
import { TextLink } from './Elements'
import { getLanguages } from '@/lib/github'

const selected = [
  ...projects.filter((p) => p.link.startsWith(profile.socials.github)),
  { title: 'LeetCode solutions', link: repo('Nitesh-LeetCode-Solutions') },
  { title: 'Personal portfolio', link: repo('Nitesh_Singh_SR_Portfolio') },
]

export async function GitHubSection() {
  const languages = await getLanguages()
  return (
    <section className="wrap chapter split" id="github">
      <div>
        <h2 className="heading">On GitHub</h2>
        <TextLink href={profile.socials.github}>@NiteshSingh3228</TextLink>
      </div>
      <div className="repos">
        {selected.map(({ title, link }) => (
          <a href={link} key={link} target="_blank" rel="noreferrer">
            <GitFork size={18} />
            {title}
            <small>{languages.get(link)}</small>
            <ArrowUpRight size={18} />
          </a>
        ))}
      </div>
    </section>
  )
}
