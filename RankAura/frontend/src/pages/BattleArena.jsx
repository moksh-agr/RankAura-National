import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import gsap from 'gsap'
import useUserStore from '../store/userStore'
import useProgressStore from '../store/progressStore'
import SplitText from '../components/ui/SplitText'

// Mock Data
const MOCK_MCQ = {
  question: "Which data structure provides the fastest average time complexity for both search and insert operations?",
  options: ["Array", "Linked List", "Hash Table", "Binary Search Tree"],
  correctIndex: 2
}

const MOCK_PROBLEM = {
  title: "1. Two Sum (Battle Edition)",
  difficulty: "Medium",
  description: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice.",
  examples: [
    { input: "nums = [2,7,11,15], target = 9", output: "[0,1]" }
  ],
  starterCode: {
    java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        \n    }\n}`,
    cpp: `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        \n    }\n};`
  }
}

export default function BattleArena() {
  const navigate = useNavigate()
  const { user } = useUserStore()
  const { updateBattlePoints } = useProgressStore()

  // State
  const [phase, setPhase] = useState('mcq') // 'mcq' | 'coding' | 'ended'
  const [timeLeft, setTimeLeft] = useState(300) // 5 minutes
  const [code, setCode] = useState(MOCK_PROBLEM.starterCode.java)
  const [language, setLanguage] = useState('java')
  const [output, setOutput] = useState('Console ready.')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [battleResult, setBattleResult] = useState(null) // 'victory' | 'defeat'

  const overlayRef = useRef(null)
  const mcqRef = useRef(null)
  const particlesRef = useRef(null)

  // Timer countdown
  useEffect(() => {
    if (phase !== 'coding' && phase !== 'mcq') return
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          handleTimeUp()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [phase])

  // Opponent Simulation Logic
  useEffect(() => {
    if (phase !== 'coding') return

    // Opponent will magically "solve" it between 30 to 45 seconds
    const opponentSolveTime = Math.floor(Math.random() * 15000) + 30000 
    
    const opponentTimer = setTimeout(() => {
      if (phase === 'coding') {
        endBattle('defeat')
      }
    }, opponentSolveTime)

    return () => clearTimeout(opponentTimer)
  }, [phase])

  const handleTimeUp = () => {
    if (phase !== 'ended') endBattle('defeat')
  }

  const handleMCQSelect = (index) => {
    if (index === MOCK_MCQ.correctIndex) {
      // Correct! Move to coding phase
      gsap.to(mcqRef.current, {
        opacity: 0, scale: 0.9, duration: 0.5, ease: 'power2.in',
        onComplete: () => setPhase('coding')
      })
    } else {
      // Wrong answer logic - normally maybe minus time or points, let's just shake it
      gsap.fromTo(mcqRef.current, 
        { x: -10 }, { x: 10, duration: 0.1, yoyo: true, repeat: 5, clearProps: 'x' }
      )
    }
  }

  const handleRun = () => {
    setIsEvaluating(true)
    setOutput('Compiling code...\nRunning test cases...')
    setTimeout(() => {
      setIsEvaluating(false)
      setOutput('Test cases evaluated:\nInput: [2,7,11,15], target = 9\nOutput: [0,1]\nExpected: [0,1]\n\nResult: Accepted.')
    }, 1000)
  }

  const handleSubmit = () => {
    setIsEvaluating(true)
    setOutput('Submitting to battle server...')
    
    setTimeout(() => {
      setIsEvaluating(false)
      // For demo, assume submit always passes if they click it
      endBattle('victory')
    }, 1500)
  }

  const endBattle = (result) => {
    setPhase('ended')
    setBattleResult(result)
    
    if (result === 'victory') {
      updateBattlePoints(80)
      triggerParticleBurst()
    } else {
      updateBattlePoints(-50)
    }

    gsap.fromTo(overlayRef.current, 
      { opacity: 0, display: 'flex' },
      { opacity: 1, duration: 0.5 }
    )
  }

  const triggerParticleBurst = () => {
    const canvas = particlesRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles = []
    for (let i = 0; i < 200; i++) {
      particles.push({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        vx: (Math.random() - 0.5) * 30,
        vy: (Math.random() - 0.5) * 30,
        size: Math.random() * 4 + 2,
        color: ['#00FF66', '#FFFFFF', '#00D4FF'][Math.floor(Math.random() * 3)],
        life: 1.0,
        decay: Math.random() * 0.02 + 0.01
      })
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      let alive = false
      particles.forEach(p => {
        if (p.life > 0) {
          alive = true
          p.x += p.vx
          p.y += p.vy
          p.vx *= 0.98
          p.vy *= 0.98
          p.life -= p.decay
          ctx.globalAlpha = Math.max(0, p.life)
          ctx.fillStyle = p.color
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
        }
      })
      if (alive) requestAnimationFrame(animate)
    }
    animate()
  }

  // Format time MM:SS
  const mins = Math.floor(timeLeft / 60)
  const secs = timeLeft % 60
  const timeStr = `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#030305', color: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
      
      {/* Particle Canvas for Victory */}
      <canvas ref={particlesRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 100 }} />

      {/* Battle Header */}
      <div style={{ height: '70px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px', background: '#0a0a0f', zIndex: 10 }}>
        
        {/* Player Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(45deg, #00D4FF, #7B2FBE)', border: '2px solid #fff' }} />
          <div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: '20px', lineHeight: 1 }}>{user?.displayName || 'YOU'}</div>
            <div style={{ fontFamily: 'Sora', fontSize: '12px', color: '#00D4FF' }}>AURA ALIVE</div>
          </div>
        </div>

        {/* Timer & Status */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: timeLeft < 60 ? '#FF6B6B' : '#00FF66', letterSpacing: '2px' }}>
            {timeStr}
          </div>
          <div style={{ fontFamily: 'Sora', fontSize: '10px', color: 'rgba(255,255,255,0.5)', letterSpacing: '4px' }}>
            {phase === 'mcq' ? 'PHASE 1: MCQ' : phase === 'coding' ? 'PHASE 2: FIRST TO SOLVE' : 'MATCH CONCLUDED'}
          </div>
        </div>

        {/* Opponent Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', textAlign: 'right' }}>
          <div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: '20px', lineHeight: 1 }}>ANONYMOUS_FOX</div>
            <div style={{ fontFamily: 'Sora', fontSize: '12px', color: '#FF6B6B' }}>AURA ALIVE</div>
          </div>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(45deg, #FF6B6B, #FFB347)', border: '2px solid #fff' }} />
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        
        {/* Left: Problem Statement */}
        <div style={{ width: '40%', borderRight: '1px solid rgba(255,255,255,0.05)', padding: '30px', overflowY: 'auto' }}>
          <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '36px', color: '#fff', marginBottom: '10px' }}>{MOCK_PROBLEM.title}</h2>
          <span style={{ display: 'inline-block', padding: '4px 12px', background: 'rgba(255,179,71,0.1)', color: '#FFB347', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', marginBottom: '20px' }}>
            {MOCK_PROBLEM.difficulty}
          </span>
          <p style={{ fontFamily: 'Sora', fontSize: '15px', color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, marginBottom: '30px' }}>
            {MOCK_PROBLEM.description}
          </p>
          {MOCK_PROBLEM.examples.map((ex, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '15px' }}>
              <p style={{ fontFamily: 'monospace', fontSize: '13px', color: '#fff', margin: '0 0 5px 0' }}>Input: {ex.input}</p>
              <p style={{ fontFamily: 'monospace', fontSize: '13px', color: '#00FF66', margin: 0 }}>Output: {ex.output}</p>
            </div>
          ))}

          {/* Fake Opponent Cursor Indicator */}
          {phase === 'coding' && (
            <div style={{ marginTop: '40px', padding: '15px', background: 'rgba(255,107,107,0.1)', borderRadius: '8px', border: '1px solid rgba(255,107,107,0.3)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#FF6B6B', animation: 'pulse 1s infinite' }} />
              <span style={{ fontFamily: 'Sora', fontSize: '12px', color: '#FF6B6B' }}>Opponent is typing...</span>
            </div>
          )}
        </div>

        {/* Right: Code Editor & Console */}
        <div style={{ width: '60%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          
          {/* MCQ Overlay */}
          {phase === 'mcq' && (
            <div ref={mcqRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(3,3,5,0.95)', zIndex: 20, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '60px', backdropFilter: 'blur(10px)' }}>
              <h3 style={{ fontFamily: 'Bebas Neue', fontSize: '40px', color: '#FFB347', marginBottom: '30px' }}>PHASE 1: MCQ KICKOFF</h3>
              <p style={{ fontFamily: 'Sora', fontSize: '18px', color: '#fff', lineHeight: 1.5, marginBottom: '40px' }}>
                {MOCK_MCQ.question}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {MOCK_MCQ.options.map((opt, i) => (
                  <button 
                    key={i}
                    onClick={() => handleMCQSelect(i)}
                    style={{
                      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                      color: '#fff', padding: '20px', borderRadius: '8px', textAlign: 'left',
                      fontFamily: 'Sora', fontSize: '16px', cursor: 'none', transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 20px', background: '#0a0a0f', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <select 
              value={language} onChange={(e) => {setLanguage(e.target.value); setCode(MOCK_PROBLEM.starterCode[e.target.value])}}
              style={{ background: 'transparent', color: '#fff', border: 'none', outline: 'none', fontFamily: 'Sora', fontSize: '13px' }}>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
            </select>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={handleRun} disabled={isEvaluating || phase !== 'coding'} style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none', padding: '6px 16px', borderRadius: '4px', fontFamily: 'Sora', fontSize: '13px', cursor: 'none' }}>
                Run
              </button>
              <button onClick={handleSubmit} disabled={isEvaluating || phase !== 'coding'} style={{ background: '#00FF66', color: '#030305', border: 'none', padding: '6px 16px', borderRadius: '4px', fontFamily: 'Sora', fontSize: '13px', fontWeight: 'bold', cursor: 'none' }}>
                Submit to Win
              </button>
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(v) => setCode(v)}
              options={{ minimap: { enabled: false }, fontSize: 14, fontFamily: 'JetBrains Mono' }}
            />
          </div>

          <div style={{ height: '200px', background: '#0a0a0f', borderTop: '1px solid rgba(255,255,255,0.05)', padding: '15px', fontFamily: 'monospace', fontSize: '13px', color: 'rgba(255,255,255,0.6)', whiteSpace: 'pre-wrap' }}>
            {output}
          </div>
        </div>
      </div>

      {/* Cinematic End Overlay */}
      <div 
        ref={overlayRef}
        style={{
          display: 'none', position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(3,3,5,0.95)', zIndex: 101, flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(10px)'
        }}
      >
        <h1 style={{ 
          fontFamily: 'Bebas Neue', fontSize: '150px', margin: 0,
          color: battleResult === 'victory' ? '#00FF66' : '#FF6B6B',
          textShadow: `0 0 50px ${battleResult === 'victory' ? 'rgba(0,255,102,0.5)' : 'rgba(255,107,107,0.5)'}`
        }}>
          {battleResult === 'victory' ? 'VICTORY' : 'DEFEAT'}
        </h1>
        <p style={{ fontFamily: 'Sora', fontSize: '32px', color: '#fff', margin: '20px 0 40px 0' }}>
          {battleResult === 'victory' ? '+80 AURA POINTS' : '-50 AURA POINTS'}
        </p>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{
            background: 'transparent', border: '2px solid rgba(255,255,255,0.2)',
            color: '#fff', padding: '16px 40px', borderRadius: '50px',
            fontFamily: 'Bebas Neue', fontSize: '24px', letterSpacing: '2px', cursor: 'none'
          }}>
          RETURN TO DASHBOARD
        </button>
      </div>

    </div>
  )
}
