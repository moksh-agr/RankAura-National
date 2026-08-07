import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import Leaderboard from './pages/Leaderboard'
import SubjectPage from './pages/SubjectPage'
import Arena from './pages/Arena'
import DyslexicHome from './pages/DyslexicHome'
import SelectPath from './pages/SelectPath'
import Warriors from './pages/Warriors'
import Artists from './pages/Artists'
import Cursor from './components/ui/Cursor'
import BossEntry from './components/ui/BossEntry'
import BattleMatchmaking from './pages/BattleMatchmaking'
import BattleArena from './pages/BattleArena'

function App() {
  return (
    <Router>
      <BossEntry />
      <Cursor />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/select-path" element={<SelectPath />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/warriors" element={<Warriors />} />
        <Route path="/artists" element={<Artists />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/subject/:subjectId" element={<SubjectPage />} />
        <Route path="/arena/:domainId/:problemId" element={<Arena />} />
        <Route path="/dyslexic" element={<DyslexicHome />} />
        <Route path="/battle" element={<BattleMatchmaking />} />
        <Route path="/battle/arena" element={<BattleArena />} />
      </Routes>
    </Router>
  )
}

export default App
