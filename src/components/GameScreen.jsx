import React, { useEffect, useRef, useState, useCallback } from 'react'
import { playAbsorbSound, playWinSound } from '../audio/audioSystem.js'

// ─── Grid resolution ────────────────────────────────────────────────────────
const COLS = 22
const ROWS = 38

// ─── Wood grain (static, computed once) ────────────────────────────────────
const GRAIN_LINES = Array.from({ length: 22 }, (_, i) => ({
  offset: (i / 21) * 1.05 - 0.025,
  amp: 3 + Math.random() * 8,
  freq: 0.008 + Math.random() * 0.012,
  phase: Math.random() * Math.PI * 2,
  alpha: 0.04 + Math.random() * 0.06,
}))

// ─── Helpers ────────────────────────────────────────────────────────────────
function buildWetGrid(rows, cols, level) {
  const wet = new Float32Array(rows * cols)
  const { numPuddles, puddleSizeMin, puddleSizeMax } = level

  for (let p = 0; p < numPuddles; p++) {
    // Keep puddles away from center start zone
    let cx, cy
    do {
      cx = 1.5 + Math.random() * (cols - 3)
      cy = 1.5 + Math.random() * (rows - 3)
    } while (Math.abs(cx - cols / 2) < 3 && Math.abs(cy - rows * 0.72) < 4)

    const radius = puddleSizeMin + Math.random() * (puddleSizeMax - puddleSizeMin)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dist = Math.sqrt((c - cx) ** 2 + (r - cy) ** 2)
        if (dist < radius) {
          const add = (1 - dist / radius) * (0.7 + Math.random() * 0.3)
          wet[r * cols + c] = Math.min(1, wet[r * cols + c] + add)
        }
      }
    }
  }
  return wet
}

function countWetCells(wet, threshold = 0.25) {
  let n = 0
  for (let i = 0; i < wet.length; i++) if (wet[i] >= threshold) n++
  return n
}

// ─── Drawing functions ───────────────────────────────────────────────────────
function drawWoodBar(ctx, W, H) {
  // Base fill
  const base = ctx.createLinearGradient(0, 0, W * 0.6, H)
  base.addColorStop(0,   '#2c1c0d')
  base.addColorStop(0.35,'#38200e')
  base.addColorStop(0.7, '#2a1a0b')
  base.addColorStop(1,   '#1e1208')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // Grain lines
  ctx.save()
  for (const g of GRAIN_LINES) {
    ctx.strokeStyle = `rgba(55,32,8,${g.alpha})`
    ctx.lineWidth = 0.8 + Math.random() * 0.6
    ctx.beginPath()
    const y0 = g.offset * H
    ctx.moveTo(0, y0)
    for (let x = 0; x <= W; x += 6) {
      ctx.lineTo(x, y0 + Math.sin(x * g.freq + g.phase) * g.amp)
    }
    ctx.stroke()
  }
  ctx.restore()

  // Subtle vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.85)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(0,0,0,0.35)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)
}

function drawWet(ctx, wet, cols, rows, CW, CH) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = wet[r * cols + c]
      if (v < 0.04) continue
      const cx = (c + 0.5) * CW
      const cy = (r + 0.5) * CH
      const rad = CW * 0.72 * Math.min(1, v * 1.1)
      const grd = ctx.createRadialGradient(cx - rad * 0.15, cy - rad * 0.1, 0, cx, cy, rad)
      grd.addColorStop(0,   `rgba(160,215,255,${v * 0.52})`)
      grd.addColorStop(0.5, `rgba(100,175,240,${v * 0.28})`)
      grd.addColorStop(1,   `rgba(80,150,220,0)`)
      ctx.fillStyle = grd
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // Reflective sheen on wet areas
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = wet[r * cols + c]
      if (v < 0.4) continue
      const cx = (c + 0.5) * CW
      const cy = (r + 0.5) * CH
      const rad = CW * 0.3 * v
      const g2 = ctx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, 0, cx, cy, rad)
      g2.addColorStop(0, `rgba(200,230,255,${v * 0.12})`)
      g2.addColorStop(1, 'rgba(200,230,255,0)')
      ctx.fillStyle = g2
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

function drawCoaster(ctx, x, y, R) {
  // Drop shadow
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.55)'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 5

  // Cork body
  const cork = ctx.createRadialGradient(x - R * 0.28, y - R * 0.28, R * 0.05, x, y, R)
  cork.addColorStop(0,   '#d4a85a')
  cork.addColorStop(0.45,'#b8883a')
  cork.addColorStop(0.85,'#9a6c22')
  cork.addColorStop(1,   '#7a5010')
  ctx.fillStyle = cork
  ctx.beginPath()
  ctx.arc(x, y, R, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Cork grain rings
  for (let i = 1; i <= 4; i++) {
    ctx.strokeStyle = `rgba(80,48,10,${0.12 + i * 0.04})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(x, y, R * (i / 5.2), 0, Math.PI * 2)
    ctx.stroke()
  }

  // Outer rim
  ctx.strokeStyle = 'rgba(60,35,8,0.6)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(x, y, R, 0, Math.PI * 2)
  ctx.stroke()

  // Rim highlight
  ctx.strokeStyle = 'rgba(220,170,80,0.3)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(x, y - R * 0.05, R * 0.95, Math.PI * 1.1, Math.PI * 1.9)
  ctx.stroke()
}

function drawGlass(ctx, x, y, R) {
  const GR = R * 0.6
  const gy = y - GR * 0.08

  // Glass shadow on coaster
  ctx.save()
  ctx.globalAlpha = 0.18
  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.ellipse(x, y + GR * 0.15, GR * 0.65, GR * 0.22, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Liquid inside (beer amber)
  ctx.save()
  ctx.globalAlpha = 0.28
  const beer = ctx.createRadialGradient(x, gy + GR * 0.1, 0, x, gy, GR * 0.78)
  beer.addColorStop(0, '#e8c060')
  beer.addColorStop(1, '#c09030')
  ctx.fillStyle = beer
  ctx.beginPath()
  ctx.arc(x, gy, GR * 0.78, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Glass body (translucent)
  ctx.save()
  const glass = ctx.createRadialGradient(x - GR * 0.3, gy - GR * 0.3, 0, x, gy, GR)
  glass.addColorStop(0,   'rgba(240,248,255,0.22)')
  glass.addColorStop(0.55,'rgba(200,228,255,0.08)')
  glass.addColorStop(1,   'rgba(160,200,240,0.04)')
  ctx.fillStyle = glass
  ctx.beginPath()
  ctx.arc(x, gy, GR, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Glass rim
  ctx.strokeStyle = 'rgba(210,235,255,0.75)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(x, gy, GR, 0, Math.PI * 2)
  ctx.stroke()

  // Highlight arc
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(x, gy, GR * 0.88, Math.PI * 1.15, Math.PI * 1.65)
  ctx.stroke()
  ctx.lineCap = 'butt'

  // Condensation drops on glass
  ctx.fillStyle = 'rgba(180,220,255,0.45)'
  const dropPositions = [
    { a: -0.6, t: 0.75 }, { a: 0.3, t: 0.82 }, { a: 1.1, t: 0.7 },
    { a: -1.4, t: 0.78 }, { a: 2.0, t: 0.72 },
  ]
  for (const dp of dropPositions) {
    const dx = x + Math.cos(dp.a) * GR * dp.t
    const dy = gy + Math.sin(dp.a) * GR * dp.t
    ctx.beginPath()
    ctx.arc(dx, dy, 1.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save()
    ctx.globalAlpha = p.life * 0.7
    ctx.fillStyle = `rgba(140,200,255,1)`
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function GameScreen({ level, onComplete, onBack, hasNext, onNext }) {
  const canvasRef = useRef(null)
  const stateRef  = useRef(null)   // mutable game state, avoids re-render churn
  const rafRef    = useRef(null)
  const wonRef    = useRef(false)

  const [progress, setProgress] = useState(0)        // 0–100
  const [elapsedTime, setElapsedTime] = useState(0)
  const [levelComplete, setLevelComplete] = useState(false)
  const [coasterPos, setCoasterPos] = useState(null) // for react-rendered HUD hint

  const timerRef    = useRef(null)
  const startRef    = useRef(Date.now())
  const absorbAudio = useRef(0)  // throttle

  // ── Init / resize ────────────────────────────────────────────────────────
  const initGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const W = window.innerWidth
    const H = window.innerHeight
    canvas.width  = W * dpr
    canvas.height = H * dpr
    canvas.style.width  = W + 'px'
    canvas.style.height = H + 'px'
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)

    const CW = W / COLS
    const CH = H / ROWS
    const R  = Math.round(Math.min(W, H) * 0.09)

    const wet = buildWetGrid(ROWS, COLS, level)
    const initialWet = countWetCells(wet)

    stateRef.current = {
      W, H, CW, CH, R, wet,
      initialWet,
      driedCount: 0,
      coaster: { x: W / 2, y: H * 0.72 },
      dragging: false,
      particles: [],
    }

    wonRef.current = false
    setProgress(0)
    setLevelComplete(false)
    startRef.current = Date.now()
  }, [level])

  useEffect(() => {
    initGame()
    window.addEventListener('resize', initGame)
    return () => window.removeEventListener('resize', initGame)
  }, [initGame])

  // ── Timer ────────────────────────────────────────────────────────────────
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startRef.current) / 1000))
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [level])

  // ── Render loop ──────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let lastProgress = 0

    function tick() {
      const s = stateRef.current
      if (!s) { rafRef.current = requestAnimationFrame(tick); return }

      const ctx = canvas.getContext('2d')
      const { W, H, CW, CH, R, wet, coaster, particles } = s

      // Clear
      ctx.clearRect(0, 0, W, H)

      // Draw
      drawWoodBar(ctx, W, H)
      drawWet(ctx, wet, COLS, ROWS, CW, CH)
      drawParticles(ctx, particles)
      drawCoaster(ctx, coaster.x, coaster.y, R)
      drawGlass(ctx, coaster.x, coaster.y, R)

      // Update particles
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.06
        p.life -= 0.04
      }
      s.particles = particles.filter(p => p.life > 0)

      // Progress — sample every few frames for perf
      if (Math.random() < 0.15) {
        const pct = s.initialWet > 0
          ? Math.min(100, Math.round(s.driedCount / s.initialWet * 100))
          : 0
        if (pct !== lastProgress) {
          lastProgress = pct
          setProgress(pct)
          if (pct >= level.targetClean && !wonRef.current) {
            wonRef.current = true
            clearInterval(timerRef.current)
            playWinSound()
            setTimeout(() => setLevelComplete(true), 700)
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [level])

  // ── Absorption ───────────────────────────────────────────────────────────
  const absorb = useCallback((x, y) => {
    const s = stateRef.current
    if (!s) return
    const { wet, CW, CH, R } = s
    const absorbR = R * 0.92
    let absorbed = false

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c
        if (wet[idx] < 0.04) continue
        const cx = (c + 0.5) * CW
        const cy = (r + 0.5) * CH
        const dist = Math.sqrt((cx - x) ** 2 + (cy - y) ** 2)
        if (dist < absorbR) {
          const wasCounted = wet[idx] >= 0.25
          const rate = 0.12 + (1 - dist / absorbR) * 0.14
          wet[idx] = Math.max(0, wet[idx] - rate)
          if (wasCounted && wet[idx] < 0.25) {
            s.driedCount++
            absorbed = true
            if (Math.random() < 0.25) {
              s.particles.push({
                x: cx + (Math.random() - 0.5) * CW,
                y: cy,
                vx: (Math.random() - 0.5) * 1.8,
                vy: -0.8 - Math.random() * 1.4,
                life: 0.8 + Math.random() * 0.4,
                r: 2 + Math.random() * 3,
              })
            }
          }
        }
      }
    }

    // Throttled absorb sound
    const now = Date.now()
    if (absorbed && now - absorbAudio.current > 120) {
      absorbAudio.current = now
      playAbsorbSound()
    }
  }, [])

  // ── Pointer events ───────────────────────────────────────────────────────
  const getXY = (e) => {
    const t = e.touches?.[0] ?? e.changedTouches?.[0] ?? e
    return { x: t.clientX, y: t.clientY }
  }

  const onPointerDown = useCallback((e) => {
    e.preventDefault()
    const { x, y } = getXY(e)
    const s = stateRef.current
    if (!s) return
    const dist = Math.sqrt((x - s.coaster.x) ** 2 + (y - s.coaster.y) ** 2)
    if (dist < s.R * 1.8) {
      s.dragging = true
    }
  }, [])

  const onPointerMove = useCallback((e) => {
    e.preventDefault()
    const s = stateRef.current
    if (!s?.dragging) return
    const { x, y } = getXY(e)
    // Clamp within screen
    s.coaster.x = Math.max(s.R, Math.min(s.W - s.R, x))
    s.coaster.y = Math.max(s.R, Math.min(s.H - s.R, y))
    absorb(s.coaster.x, s.coaster.y)
  }, [absorb])

  const onPointerUp = useCallback((e) => {
    const s = stateRef.current
    if (s) s.dragging = false
  }, [])

  // ── Render ───────────────────────────────────────────────────────────────
  const minutes = Math.floor(elapsedTime / 60)
  const seconds = elapsedTime % 60
  const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', touchAction: 'none', userSelect: 'none' }}>
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchStart={onPointerDown}
        onTouchMove={onPointerMove}
        onTouchEnd={onPointerUp}
      />

      {/* HUD */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 16px',
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 100%)',
        pointerEvents: 'none',
      }}>
        {/* Back */}
        <button
          onPointerDown={(e) => { e.stopPropagation(); onBack() }}
          style={{
            background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 8, color: '#e0d0b0', fontSize: 18, cursor: 'pointer',
            padding: '6px 10px', pointerEvents: 'all', touchAction: 'manipulation',
          }}
        >←</button>

        {/* Progress bar */}
        <div style={{ flex: 1, margin: '0 14px' }}>
          <div style={{
            height: 10, borderRadius: 5,
            background: 'rgba(255,255,255,0.15)',
            overflow: 'hidden',
            boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.4)',
          }}>
            <div style={{
              height: '100%', width: `${progress}%`,
              background: 'linear-gradient(90deg, #50d090, #90f0c0)',
              borderRadius: 5,
              transition: 'width 0.3s',
              boxShadow: '0 0 8px rgba(80,200,140,0.6)',
            }} />
          </div>
          <div style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 10, color: 'rgba(200,220,200,0.7)',
            marginTop: 3, textAlign: 'center', letterSpacing: 1,
          }}>
            {progress}% CLEAN · TARGET {level.targetClean}%
          </div>
        </div>

        {/* Timer */}
        <div style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 15, fontWeight: 700, color: '#d0c090',
          minWidth: 44, textAlign: 'right',
        }}>{timeStr}</div>
      </div>

      {/* Level name */}
      <div style={{
        position: 'fixed', bottom: 20, left: 0, right: 0,
        textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          display: 'inline-block',
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 11, color: 'rgba(200,180,120,0.5)',
          letterSpacing: 2,
        }}>{level.name}</div>
      </div>

      {/* Hint (first few seconds) */}
      {progress === 0 && elapsedTime < 4 && (
        <div style={{
          position: 'fixed', bottom: 80, left: 0, right: 0,
          textAlign: 'center', pointerEvents: 'none',
          animation: 'fadeInOut 4s forwards',
        }}>
          <div style={{
            display: 'inline-block',
            background: 'rgba(0,0,0,0.55)',
            borderRadius: 20, padding: '8px 18px',
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 12, color: '#b0d0ff',
            letterSpacing: 1,
          }}>drag the coaster to clean up</div>
        </div>
      )}

      {/* Level complete overlay */}
      {levelComplete && (
        <LevelComplete
          level={level}
          elapsedTime={elapsedTime}
          onNext={onNext}
          onBack={onBack}
          hasNext={hasNext}
        />
      )}
    </div>
  )
}

// ─── Level complete overlay ──────────────────────────────────────────────────
function LevelComplete({ level, elapsedTime, onNext, onBack, hasNext }) {
  const stars = elapsedTime <= level.starTimes[0] ? 3
    : elapsedTime <= level.starTimes[1] ? 2
    : 1

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(10,20,8,0.9)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 20, zIndex: 100,
      animation: 'slideUp 0.4s ease-out',
    }}>
      <div style={{
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 11, color: '#50c090', letterSpacing: 4,
        border: '1px solid #50c090', borderRadius: 6,
        padding: '8px 16px',
      }}>BAR'S CLEAN</div>

      <div style={{
        fontFamily: "'Press Start 2P', monospace",
        fontSize: 18, color: '#d4a840',
        textAlign: 'center', lineHeight: 1.6,
        textShadow: '0 0 20px rgba(212,168,64,0.4)',
      }}>NICE WORK,<br />BARTENDER.</div>

      <div style={{ display: 'flex', gap: 16 }}>
        {[1, 2, 3].map(n => (
          <div key={n} style={{
            fontSize: 42,
            opacity: n <= stars ? 1 : 0.2,
            filter: n <= stars ? 'drop-shadow(0 0 8px #ffd700)' : 'none',
            animation: n <= stars ? `starPop 0.4s ${n * 0.15}s both` : 'none',
          }}>⭐</div>
        ))}
      </div>

      <div style={{
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 13, color: '#a09060',
        textAlign: 'center', lineHeight: 2,
      }}>
        {Math.floor(elapsedTime / 60)}:{String(elapsedTime % 60).padStart(2, '0')} &nbsp;·&nbsp; {stars} star{stars !== 1 ? 's' : ''}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 280 }}>
        {hasNext && (
          <button className="game-btn primary" onClick={onNext}>
            NEXT LEVEL
          </button>
        )}
        <button className="game-btn secondary" onClick={onBack}>
          LEVEL SELECT
        </button>
      </div>
    </div>
  )
}
