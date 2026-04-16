import React from 'react'
import { playSelectSound } from '../audio/audioSystem.js'

export default function IntroScreen({ onPlay }) {
  return (
    <div className="intro-screen">
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 52, marginBottom: 8 }}>🍺</div>
        <div className="intro-title">LAST<br />ROUND</div>
        <div className="intro-subtitle">clean the bar before closing</div>
      </div>

      <div style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', gap: 10,
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 12, color: '#a09060',
        letterSpacing: 1,
        padding: '16px 24px',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(200,160,60,0.15)',
        borderRadius: 12,
        maxWidth: 300, width: '90%',
        lineHeight: 2,
      }}>
        <div>drag the coaster over spills</div>
        <div style={{ color: 'rgba(160,140,80,0.5)' }}>· · ·</div>
        <div>clean the bar to finish the night</div>
      </div>

      <button
        className="game-btn primary"
        style={{ maxWidth: 300, width: '90%' }}
        onClick={() => { playSelectSound(); onPlay() }}
      >
        PLAY
      </button>
    </div>
  )
}
