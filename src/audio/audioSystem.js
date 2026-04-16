let ctx = null

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  return ctx
}

function playTone(freq, type, duration, gain, time) {
  try {
    const ac = getCtx()
    const osc = ac.createOscillator()
    const env = ac.createGain()
    osc.connect(env)
    env.connect(ac.destination)
    osc.type = type
    osc.frequency.setValueAtTime(freq, time)
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(gain, time + 0.01)
    env.gain.exponentialRampToValueAtTime(0.001, time + duration)
    osc.start(time)
    osc.stop(time + duration)
  } catch {}
}

export function playAbsorbSound() {
  try {
    const ac = getCtx()
    const t = ac.currentTime
    // Soft wet squelch
    const buf = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.15
    }
    const src = ac.createBufferSource()
    src.buffer = buf
    const filter = ac.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 400 + Math.random() * 200
    filter.Q.value = 2
    src.connect(filter)
    filter.connect(ac.destination)
    src.start(t)
  } catch {}
}

export function playWinSound() {
  try {
    const ac = getCtx()
    const t = ac.currentTime
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      playTone(freq, 'sine', 0.4, 0.18, t + i * 0.12)
    })
  } catch {}
}

export function playSelectSound() {
  try {
    const ac = getCtx()
    playTone(440, 'sine', 0.12, 0.1, ac.currentTime)
  } catch {}
}
