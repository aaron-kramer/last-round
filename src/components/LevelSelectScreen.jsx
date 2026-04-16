import React from 'react'
import { playSelectSound } from '../audio/audioSystem.js'

export default function LevelSelectScreen({ levels, completedLevels, bestTimes, onSelect, onBack }) {
  return (
    <div className="level-select-screen">
      <button
        onClick={onBack}
        style={{
          alignSelf: 'flex-start',
          background: 'none', border: 'none',
          color: '#a09060', fontSize: 20, cursor: 'pointer',
          padding: '4px 0', touchAction: 'manipulation',
        }}
      >←</button>

      <div style={{
        fontFamily: "'Press Start 2P', monospace",
        fontSize: 10, color: '#c8a040',
        letterSpacing: 2, marginBottom: 4,
      }}>SELECT SHIFT</div>

      {levels.map((level, i) => {
        const unlocked = i === 0 || completedLevels.has(levels[i - 1].id)
        const best = bestTimes[level.id]
        return (
          <button
            key={level.id}
            className={`level-card${unlocked ? '' : ' locked'}`}
            onClick={() => { if (unlocked) { playSelectSound(); onSelect(level) } }}
            disabled={!unlocked}
          >
            <div style={{
              fontFamily: "'Press Start 2P', monospace",
              fontSize: 9, color: '#c8a040', marginBottom: 6,
            }}>{level.name}</div>
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 15, fontWeight: 700, color: '#e8d8a0',
              marginBottom: 4,
            }}>{level.subtitle}</div>
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 11, color: '#807050',
            }}>{level.description}</div>
            {best && (
              <div style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 10, color: '#80a070', marginTop: 6,
              }}>
                best: {Math.floor(best / 60)}:{String(best % 60).padStart(2, '0')}
              </div>
            )}
            {!unlocked && (
              <div style={{ fontSize: 20, marginTop: 8 }}>🔒</div>
            )}
          </button>
        )
      })}
    </div>
  )
}
