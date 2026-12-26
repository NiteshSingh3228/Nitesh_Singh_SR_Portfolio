'use client'

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { Pause, Play } from 'lucide-react'
import { installCursor } from './cursor'
import { startScenes } from './scenes'

const key = 'ns:motion'
const media = '(prefers-reduced-motion: reduce)'
let override: boolean | undefined
function preference() {
  if (override !== undefined) return override
  try {
    const choice = localStorage.getItem(key)
    if (choice) return choice === 'quick'
  } catch {
    /* Storage is optional. */
  }
  return matchMedia(media).matches
}
function subscribe(callback: () => void) {
  const query = matchMedia(media)
  window.addEventListener('preference', callback)
  query.addEventListener('change', callback)
  return () => {
    window.removeEventListener('preference', callback)
    query.removeEventListener('change', callback)
  }
}

type Settings = { quick: boolean; paused: boolean; toggleQuick: () => void; togglePause: () => void }
const Context = createContext<Settings | null>(null)
export function useScene() {
  return useContext(Context)!
}

export function SceneProvider({ children }: { children: React.ReactNode }) {
  const quick = useSyncExternalStore(subscribe, preference, () => true)
  const [paused, setPaused] = useState(false)
  const restore = useRef<{ element: HTMLElement; top: number } | null>(null)
  const initial = useRef(true)
  useLayoutEffect(() => {
    if (restore.current) {
      const { element, top } = restore.current
      restore.current = null
      window.scrollTo(0, element.offsetTop - top)
    } else if (initial.current && quick === preference()) {
      initial.current = false
      const hash = document.getElementById(location.hash.slice(1))
      hash?.scrollIntoView()
    }
  }, [quick])
  useEffect(installCursor, [])
  useEffect(() => startScenes(quick), [quick])
  function toggleQuick() {
    // Preserve the reader's position when changing the height of the sticky sequence.
    const target = document.querySelector('.project-flight')?.getBoundingClientRect()
    const list = document.getElementById('project-list')!
    const sections = [...document.querySelectorAll<HTMLElement>('main section[id], #project-list')]
    const anchor = sections.filter((item) => item.getBoundingClientRect().top <= innerHeight * 0.35).at(-1)
    if (target && target.height && target.top <= 100 && target.bottom > 100) {
      restore.current = { element: list, top: 90 }
    } else if (anchor) {
      restore.current = { element: anchor, top: anchor.getBoundingClientRect().top }
    }
    override = !quick
    try {
      localStorage.setItem(key, override ? 'quick' : 'full')
    } catch {}
    setPaused(false)
    window.dispatchEvent(new Event('preference'))
  }
  function togglePause() {
    setPaused(!paused)
    window.dispatchEvent(new CustomEvent('pause-scenes', { detail: !paused }))
  }
  return (
    <Context.Provider value={{ quick, paused, toggleQuick, togglePause }}>
      <div className={quick ? 'compact' : 'immersive'} data-paused={paused || undefined}>
        {children}
      </div>
    </Context.Provider>
  )
}

export function MotionButton() {
  const { quick, paused, togglePause } = useScene()
  const label = paused ? 'Resume motion' : 'Pause motion'
  if (quick) return null
  return (
    <button className="icon motion" type="button" onClick={togglePause} aria-label={label} title={label}>
      {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
    </button>
  )
}
