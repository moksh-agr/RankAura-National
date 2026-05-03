import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import gsap from 'gsap'
import { DOMAIN_PROBLEMS } from '../data/curriculum'
import useProgressStore from '../store/progressStore'

export default function Arena() {
  const { domainId, problemId } = useParams()
  const navigate = useNavigate()
  
  // Safe fallback if problem doesn't exist
  const domainData = DOMAIN_PROBLEMS[domainId] || DOMAIN_PROBLEMS['dsa']
  const problem = domainData.find(p => p.id === problemId) || domainData[0]

  const [language, setLanguage] = useState('java')
  const [code, setCode] = useState(problem.starterCode[language])
  const [output, setOutput] = useState('Console ready. Awaiting execution...')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [testResult, setTestResult] = useState(null) // 'pass' | 'fail' | null

  const domainProgress = useProgressStore(state => state.progress[domainId])
  const submitSolution = useProgressStore(state => state.submitSolution)
  const overlayRef = useRef(null)

  const isSolved = domainProgress?.solved.includes(problem.id)

  // Update editor when language changes
  useEffect(() => {
    setCode(problem.starterCode[language])
    if (isSolved) {
      setOutput('Output already submitted. You have already claimed the Aura Points for this problem.')
      setTestResult('pass')
    } else {
      setOutput('Console ready. Awaiting execution...')
      setTestResult(null)
    }
  }, [language, problem, isSolved])

  const handleRun = () => {
    setIsEvaluating(true)
    setOutput('Compiling code...\nRunning test cases...')
    setTestResult(null)

    setTimeout(() => {
      setIsEvaluating(false)
      setOutput('Test cases evaluated:\nInput: [2,7,11,15], target = 9\nOutput: [0,1]\nExpected: [0,1]\n\nResult: Accepted.')
      setTestResult('pass') // Setting to pass just to color it green
    }, 1500)
  }

  const handleSubmit = () => {
    if (isSolved) return
    
    setIsEvaluating(true)
    setOutput('Submitting solution to hidden test suite...')
    setTestResult(null)

    setTimeout(() => {
      setIsEvaluating(false)
      // Mock evaluation logic
      const passed = Math.random() > 0.1 // 90% chance to pass for demo purposes
      
      if (passed) {
        setTestResult('pass')
        setOutput('SUCCESS! All 54 test cases passed.\nRuntime: 1ms (Beats 99.8%)\nMemory: 41.2MB')
        submitSolution(domainId, problem.id, problem.points)
        
        // Trigger Cinematic Success Overlay
        gsap.fromTo(overlayRef.current, 
          { opacity: 0, scale: 0.8, display: 'flex' },
          { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.5)' }
        )
      } else {
        setTestResult('fail')
        setOutput('WRONG ANSWER.\nFailed on test case 42/54.\nInput: [3,2,4], target = 6\nOutput: [0,0]\nExpected: [1,2]')
      }
    }, 2000)
  }

  const closeOverlay = () => {
    gsap.to(overlayRef.current, { 
      opacity: 0, scale: 1.2, duration: 0.4, ease: 'power2.in',
      onComplete: () => {
        overlayRef.current.style.display = 'none'
      }
    })
  }

  return (
    <div style={{ minHeight: '100vh', background: '#030305', color: '#fff', display: 'flex', flexDirection: 'column' }}>
      
      {/* Top Navigation */}
      <nav style={{
        height: '60px', borderBottom: '1px solid rgba(255,255,255,0.05)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 24px',
        background: '#0a0a0f'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <span 
            className="magnetic" 
            onClick={() => navigate(`/subject/${domainId}`)}
            style={{ cursor: 'none', color: 'rgba(255,255,255,0.5)' }}
          >
            ← BACK
          </span>
          <span style={{ fontFamily: 'Bebas Neue', fontSize: '24px', letterSpacing: '2px' }}>RANKAURA ARENA</span>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={handleRun}
            disabled={isEvaluating}
            style={{
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
              color: '#fff', padding: '6px 16px', borderRadius: '4px', cursor: 'none',
              fontFamily: 'Sora', fontSize: '13px', fontWeight: 600
            }}>
            Run Code
          </button>
          <button 
            onClick={handleSubmit}
            disabled={isEvaluating || isSolved}
            style={{
              background: isSolved ? 'rgba(0, 255, 102, 0.2)' : '#00D4FF', 
              border: isSolved ? '1px solid #00FF66' : 'none',
              color: isSolved ? '#00FF66' : '#030305', 
              padding: '6px 16px', borderRadius: '4px', cursor: 'none',
              fontFamily: 'Sora', fontSize: '13px', fontWeight: 700,
              opacity: (isEvaluating || isSolved) ? 0.7 : 1
            }}>
            {isSolved ? 'Solved' : 'Submit'}
          </button>
        </div>
      </nav>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        
        {/* Left Panel: Problem Description */}
        <div style={{ width: '40%', borderRight: '1px solid rgba(255,255,255,0.05)', padding: '32px', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h1 style={{ fontFamily: 'Sora', fontSize: '28px', fontWeight: 700, margin: 0 }}>{problem.title}</h1>
            {isSolved && (
              <span style={{ background: 'rgba(0,255,102,0.1)', color: '#00FF66', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, border: '1px solid rgba(0,255,102,0.3)' }}>
                ✓ COMPLETED
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
            <span style={{ color: problem.difficulty === 'Easy' ? '#00D4FF' : problem.difficulty === 'Medium' ? '#FFB347' : '#FF6B6B', fontSize: '14px', fontWeight: 600 }}>
              {problem.difficulty}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px' }}>{problem.points} Aura Points</span>
          </div>

          <p style={{ fontFamily: 'Sora', fontSize: '15px', lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', marginBottom: '32px' }}>
            {problem.description}
          </p>

          {problem.examples && problem.examples.map((ex, i) => (
            <div key={i} style={{ marginBottom: '24px' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#fff' }}>Example {i + 1}:</h4>
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <p style={{ margin: '0 0 4px 0', fontFamily: 'monospace', fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}><strong>Input:</strong> {ex.input}</p>
                <p style={{ margin: '0 0 4px 0', fontFamily: 'monospace', fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}><strong>Output:</strong> {ex.output}</p>
                {ex.explanation && <p style={{ margin: 0, fontFamily: 'monospace', fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}><strong>Explanation:</strong> {ex.explanation}</p>}
              </div>
            </div>
          ))}

          {problem.constraints && problem.constraints.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#fff' }}>Constraints:</h4>
              <ul style={{ color: 'rgba(255,255,255,0.6)', fontSize: '13px', fontFamily: 'monospace' }}>
                {problem.constraints.map((c, i) => <li key={i} style={{ marginBottom: '4px' }}>{c}</li>)}
              </ul>
            </div>
          )}
        </div>

        {/* Right Panel: Editor & Console */}
        <div style={{ width: '60%', display: 'flex', flexDirection: 'column' }}>
          
          {/* Language Selector */}
          <div style={{ padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)', background: '#0a0a0f' }}>
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)}
              disabled={isSolved}
              style={{
                background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)',
                fontFamily: 'Sora', fontSize: '13px', outline: 'none', cursor: 'none'
              }}
            >
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="c">C</option>
            </select>
          </div>

          {/* Monaco Editor */}
          <div style={{ flex: 1, opacity: isSolved ? 0.5 : 1, pointerEvents: isSolved ? 'none' : 'auto' }}>
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value)}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: 'JetBrains Mono, monospace',
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                readOnly: isSolved
              }}
            />
          </div>

          {/* Terminal Console */}
          <div style={{ 
            height: '200px', borderTop: '1px solid rgba(255,255,255,0.1)', 
            background: '#0a0a0f', padding: '16px', display: 'flex', flexDirection: 'column' 
          }}>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontFamily: 'Sora', color: '#fff', fontWeight: 600 }}>Test Result</span>
            </div>
            <div style={{ 
              flex: 1, background: '#030305', borderRadius: '8px', padding: '12px', 
              fontFamily: 'monospace', fontSize: '13px', color: testResult === 'fail' ? '#FF6B6B' : testResult === 'pass' ? '#00FF66' : 'rgba(255,255,255,0.6)',
              overflowY: 'auto', whiteSpace: 'pre-wrap'
            }}>
              {output}
            </div>
          </div>
        </div>

      </div>

      {/* Cinematic Success Overlay */}
      <div 
        ref={overlayRef}
        style={{
          display: 'none', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(3, 3, 5, 0.9)', backdropFilter: 'blur(10px)', zIndex: 9999,
          flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}
      >
        <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '120px', color: '#00D4FF', margin: 0, textShadow: '0 0 40px rgba(0, 212, 255, 0.5)' }}>
          ACCEPTED
        </h2>
        <p style={{ fontFamily: 'Sora', fontSize: '24px', color: '#fff', marginBottom: '40px' }}>
          +{problem.points} AURA POINTS
        </p>
        <button 
          onClick={closeOverlay}
          style={{
            background: 'transparent', border: '1px solid rgba(255,255,255,0.2)',
            color: '#fff', padding: '16px 40px', borderRadius: '50px', cursor: 'none',
            fontFamily: 'Bebas Neue', fontSize: '24px', letterSpacing: '2px'
          }}>
          RETURN TO PLATFORM
        </button>
      </div>

    </div>
  )
}
