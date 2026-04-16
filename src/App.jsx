import React, { useState } from 'react'
import { LEVELS } from './data/levels.js'
import IntroScreen from './components/IntroScreen.jsx'
import LevelSelectScreen from './components/LevelSelectScreen.jsx'
import GameScreen from './components/GameScreen.jsx'

export default function App() {
  const [screen, setScreen] = useState('intro')       // 'intro' | 'select' | 'game'
  const [currentLevel, setCurrentLevel] = useState(null)
  const [completedLevels, setCompletedLevels] = useState(new Set())
  const [bestTimes, setBestTimes] = useState({})

  const startLevel = (level) => {
    setCurrentLevel(level)
    setScreen('game')
  }

  const handleLevelComplete = (levelId, elapsedTime) => {
    setCompletedLevels(prev => new Set([...prev, levelId]))
    setBestTimes(prev => {
      const existing = prev[levelId]
      if (!existing || elapsedTime < existing) return { ...prev, [levelId]: elapsedTime }
      return prev
    })
  }

  const handleNext = () => {
    const idx = LEVELS.findIndex(l => l.id === currentLevel.id)
    if (idx < LEVELS.length - 1) startLevel(LEVELS[idx + 1])
    else setScreen('select')
  }

  if (screen === 'intro') {
    return <IntroScreen onPlay={() => setScreen('select')} />
  }

  if (screen === 'select') {
    return (
      <LevelSelectScreen
        levels={LEVELS}
        completedLevels={completedLevels}
        bestTimes={bestTimes}
        onSelect={startLevel}
        onBack={() => setScreen('intro')}
      />
    )
  }

  if (screen === 'game' && currentLevel) {
    const idx = LEVELS.findIndex(l => l.id === currentLevel.id)
    return (
      <GameScreen
        key={currentLevel.id}
        level={currentLevel}
        onComplete={handleLevelComplete}
        onBack={() => setScreen('select')}
        onNext={handleNext}
        hasNext={idx < LEVELS.length - 1}
      />
    )
  }

  return null
}
