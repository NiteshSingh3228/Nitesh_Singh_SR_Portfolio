// Original continuous Arctic pad. Each partial breathes at its own slow rate.
// Filter a repeating buffer of white noise *after* the loop point for seamless air.
export function createAmbience() {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)
  const pad = context.createGain()
  pad.gain.value = 0.043
  pad.connect(master)
  for (const [i, hz] of [110, 164.81, 220.12, 246.94, 329.63, 493.66].entries()) {
    const voice = context.createOscillator()
    voice.frequency.value = hz
    const level = context.createGain()
    level.gain.value = 0.48 / (i + 1)
    const tide = context.createOscillator()
    tide.frequency.value = 1 / (16 + i * 4.7)
    const depth = context.createGain()
    depth.gain.value = level.gain.value * 0.78
    tide.connect(depth).connect(level.gain)
    voice.connect(level).connect(pad)
    tide.start()
    voice.start()
  }
  const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const air = context.createBufferSource()
  air.buffer = noise
  air.loop = true
  const wind = context.createBiquadFilter()
  wind.type = 'bandpass'
  wind.frequency.value = 540
  wind.Q.value = 1.1
  air.connect(wind).connect(pad)
  air.start()

  let timer = 0
  function setActive(active: boolean) {
    clearTimeout(timer)
    const t = context.currentTime
    const gain = master.gain
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(active ? 1 : 0, t, active ? 0.38 : 0.055)
    if (active) void context.resume().catch(() => {})
    else timer = window.setTimeout(() => void context.suspend().catch(() => {}), 360)
  }
  return {
    context,
    master,
    setActive,
    dispose() {
      clearTimeout(timer)
      void context.close()
    },
  }
}
