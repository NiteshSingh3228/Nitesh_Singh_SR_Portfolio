'use client'

import { useEffect, useRef, useState } from 'react'
import { createAmbience } from './ambience'
import { MoveHorizontal, Volume2, VolumeX } from 'lucide-react'

// A short sweep of filtered noise follows the scatter and fades before the ice settles.
function gust({ context, master }: ReturnType<typeof createAmbience>) {
  const { sampleRate, currentTime: start } = context
  const wind = context.createBuffer(1, Math.ceil(sampleRate * 1.32), sampleRate)
  const samples = wind.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const source = context.createBufferSource()
  source.buffer = wind
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 1.5
  filter.frequency.setValueAtTime(220, start)
  filter.frequency.exponentialRampToValueAtTime(1650, start + 0.5)
  filter.frequency.exponentialRampToValueAtTime(350, start + 1.2)
  const envelope = context.createGain()
  envelope.gain.setValueAtTime(0, start)
  envelope.gain.linearRampToValueAtTime(0.135, start + 0.36)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + 1.28)
  source.connect(filter).connect(envelope).connect(master)
  source.start()
  return source
}

export function Sculpture() {
  const [crystal, setCrystal] = useState(false)
  const [sound, setSound] = useState(false)
  const audio = useRef<ReturnType<typeof createAmbience> | null>(null)
  const playing = useRef<AudioBufferSourceNode | null>(null)
  const enabled = useRef(false)
  function activate() {
    if (!enabled.current || document.hidden || !window.AudioContext) return
    try {
      audio.current ??= createAmbience()
      audio.current.setActive(true)
    } catch {
      enabled.current = false
      setSound(false)
    }
  }
  useEffect(() => {
    // Restored preferences still require an explicit browser gesture.
    try {
      enabled.current = localStorage.getItem('ns:sound') === 'on'
    } catch {}
    const restore = () => {
      if (!audio.current) activate()
      setSound(enabled.current)
    }
    const visibility = () => {
      if (audio.current) audio.current.setActive(enabled.current && !document.hidden && document.hasFocus())
    }
    const silence = () => audio.current?.setActive(false)
    window.addEventListener('click', restore, { once: true })
    window.addEventListener('keydown', restore, { once: true })
    window.addEventListener('blur', silence)
    window.addEventListener('focus', visibility)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('click', restore)
      window.removeEventListener('keydown', restore)
      window.removeEventListener('blur', silence)
      window.removeEventListener('focus', visibility)
      document.removeEventListener('visibilitychange', visibility)
      audio.current?.dispose()
      audio.current = null
    }
  }, [])
  function toggleSound() {
    enabled.current = !sound && !!window.AudioContext
    if (enabled.current) activate()
    else audio.current?.setActive(false)
    setSound(enabled.current)
    try {
      localStorage.setItem('ns:sound', enabled.current ? 'on' : 'off')
    } catch {}
  }
  function select(ice: boolean) {
    if (crystal === ice) return
    setCrystal(ice)
    if (enabled.current && audio.current) {
      playing.current?.stop()
      playing.current = gust(audio.current)
    }
  }
  const next = crystal ? 'polar bear' : 'ice crystal'
  return (
    <div className="terrain" data-scene="hero" data-model={crystal ? 'crystal' : 'bear'}>
      <button
        type="button"
        className="sculpture-handle"
        aria-label={'Scatter particles and form the ' + next}
        aria-describedby="model-instructions"
        title="Drag to rotate · Click to transform"
      />
      <span id="model-instructions" className="sr-only">
        Drag to rotate. Press Enter or tap to switch sculptures.
      </span>
      <div className="ice-label" aria-hidden>
        NS / 02
        <br />
        GLACIER ICE
      </div>
      <a className="ice-link" href="#projects" aria-label="View projects">
        View projects ↗
      </a>
      <div className="model-dial" role="group" aria-label="Choose sculpture">
        <button type="button" aria-pressed={!crystal} onClick={() => select(false)}>
          Polar bear
        </button>
        <MoveHorizontal size={18} aria-hidden />
        <button type="button" aria-pressed={crystal} onClick={() => select(true)}>
          Ice crystal
        </button>
        <button
          className="wind"
          type="button"
          onClick={toggleSound}
          aria-label="Wind sound and ambient music"
          aria-pressed={sound}
          title={sound ? 'Mute music and wind' : 'Enable ambient music and wind'}
        >
          {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>
    </div>
  )
}
