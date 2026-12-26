'use client'

import { useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { profile } from '@/lib/portfolio-data'
import { TextLink } from './Elements'

export function ContactSection() {
  const [state, setState] = useState<'ready' | 'sending' | 'error' | 'sent'>('ready')
  const [error, setError] = useState('')
  const [sound, setSound] = useState(true)
  const [highlight, setHighlight] = useState('NS')
  const submitting = useRef(false)
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting.current) return
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form))
    submitting.current = true
    setState('sending')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      })
      const data = await response.json()
      if (!response.ok || data.sent !== true || body.bot_field) {
        setError(data.error || 'The message could not be sent.')
        setState('error')
        return
      }
      setState('sent')
      form.reset()
      if (sound) void new Audio('/bell.wav').play().catch(() => {})
    } catch {
      setError('Delivery could not be confirmed. Check your connection and try again.')
      setState('error')
    } finally {
      submitting.current = false
    }
  }
  return (
    <section className="chapter split" id="contact">
      <div>
        <h2 className="heading">Get in touch</h2>
        <p>Have an internship opening, a project idea or a question about my work?</p>
        <TextLink href={'mailto:' + profile.email}>{profile.email}</TextLink>
        <div
          className="links"
          onPointerOver={(e) => {
            const name = (e.target as Element).closest('a')?.textContent
            if (name) setHighlight(name)
          }}
          onPointerLeave={() => setHighlight('NS')}
          onFocus={(e) => setHighlight(e.target.textContent || 'NS')}
          onBlur={() => setHighlight('NS')}
        >
          {Object.entries(profile.socials).map(([name, link]) => (
            <TextLink key={name} href={link}>
              {{ github: 'GitHub', linkedin: 'LinkedIn', instagram: 'Instagram', upwork: 'Upwork' }[name]}
            </TextLink>
          ))}
        </div>
        <div data-scene="letters" data-word={highlight} aria-hidden />
      </div>
      <form
        method="post"
        action="/api/contact"
        onSubmit={send}
        onInput={() => {
          if (state === 'sent') setState('ready')
        }}
      >
        <noscript>Enable JavaScript to send this form or use the email link.</noscript>
        <fieldset disabled={state === 'sending'} aria-busy={state === 'sending'}>
          <input type="text" name="bot_field" hidden tabIndex={-1} autoComplete="off" />
          <div className="pair">
            <label>
              Name
              <input required name="name" autoComplete="name" maxLength={100} />
            </label>
            <label>
              Email
              <input required type="email" name="email" autoComplete="email" maxLength={254} />
            </label>
          </div>
          <label>
            Message
            <textarea name="message" rows={5} maxLength={5000} required />
          </label>
          <details>
            <summary>Optional details</summary>
            <div className="pair">
              <label>
                Occupation
                <input name="occupation" maxLength={100} autoComplete="organization-title" />
              </label>
              <label>
                Organization
                <input name="organization" maxLength={100} autoComplete="organization" />
              </label>
            </div>
            <label>
              Purpose
              <input name="purpose" maxLength={150} />
            </label>
            <label className="sound">
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
              Play a bell after sending
            </label>
          </details>
          <button type="submit" className="btn filled">
            {state === 'sending' ? 'Sending…' : state === 'error' ? 'Try again' : 'Send message'}
            <ArrowUpRight size={17} />
          </button>
        </fieldset>
        <div role="status" aria-live="polite">
          {state === 'sent' && 'Message sent. Thanks for getting in touch!'}
          {state === 'error' && (
            <>
              {error}{' '}
              <a className="text-link" href={'mailto:' + profile.email}>
                Email me directly
              </a>
            </>
          )}
        </div>
      </form>
    </section>
  )
}
