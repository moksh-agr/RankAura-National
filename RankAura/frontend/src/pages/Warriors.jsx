import { useEffect, useRef, useState, useLayoutEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

// --- HELPER FUNCTIONS ---
const getDist = (l1, l2) => {
  const dx = l1.x - l2.x
  const dy = l1.y - l2.y
  return Math.sqrt(dx * dx + dy * dy)
}

const generateQuestion = (mode, level) => {
  let n1, n2, ans, op;
  const range = Math.min(5 + level * 2, 20); // Difficulty scaling
  
  if (mode === 'ADD') {
    n1 = Math.floor(Math.random() * range) + 1;
    n2 = Math.floor(Math.random() * range) + 1;
    ans = n1 + n2;
    op = '+';
  } else if (mode === 'SUBTRACT') {
    n1 = Math.floor(Math.random() * range) + 5; 
    n2 = Math.floor(Math.random() * n1); // Ensure n2 is smaller
    ans = n1 - n2;
    op = '-';
  } else if (mode === 'MULTIPLY') {
    n1 = Math.min(level + 1, 10); // Table scaling
    n2 = Math.floor(Math.random() * 10) + 1;
    ans = n1 * n2;
    op = '×';
  } else if (mode === 'DIVIDE') {
    n2 = Math.floor(Math.random() * Math.min(level + 2, 10)) + 1; // Divisor
    ans = Math.floor(Math.random() * 10) + 1; // Target answer
    n1 = n2 * ans; // Dividend (Guarantees clean division)
    op = '÷';
  }
  return { n1, n2, ans: ans.toString(), op };
}

// --- SELECTION MENU CARD ---
function ModeCard({ title, subtitle, color, onClick, index }) {
  const cardRef = useRef(null)

  const handleMouseEnter = () => {
    gsap.to(cardRef.current, { scale: 1.05, duration: 0.4, ease: 'power3.out', boxShadow: `0 0 30px ${color}40`, border: `2px solid ${color}` })
  }
  const handleMouseLeave = () => {
    gsap.to(cardRef.current, { scale: 1, duration: 0.4, ease: 'power3.out', boxShadow: `0 0 0px ${color}00`, border: `1px solid rgba(255,255,255,0.1)` })
  }

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`mode-card mode-card-${index}`}
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '24px',
        padding: '40px',
        cursor: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        backdropFilter: 'blur(10px)',
        height: '300px'
      }}
    >
      <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '64px', color: '#fff', margin: 0, lineHeight: 1 }}>{title}</h2>
      <p style={{ fontFamily: 'Sora', color, fontSize: '18px', marginTop: '10px', letterSpacing: '2px' }}>{subtitle}</p>
    </div>
  )
}

// --- MAIN COMPONENT ---
export default function Warriors() {
  const navigate = useNavigate()
  
  // App State
  const [activeMode, setActiveMode] = useState(null) // null | 'ADD' | 'SUBTRACT' | 'MULTIPLY' | 'DIVIDE'
  const [isLoading, setIsLoading] = useState(true)
  const [loadingStatus, setLoadingStatus] = useState('INITIALIZING MEDIAPIPE...')
  const [errorMsg, setErrorMsg] = useState('')
  
  // Curriculum State
  const [level, setLevel] = useState(1)
  const [currentQ, setCurrentQ] = useState({ n1: 0, n2: 0, ans: '0', op: '+' })
  const [heroMode, setHeroMode] = useState(false)
  
  // Camera & Input State
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [detectedGesture, setDetectedGesture] = useState('NONE')
  const [lockedDigit, setLockedDigit] = useState(null)
  const [inputBuffer, setInputBuffer] = useState('')
  
  // Refs for tracking
  const stabilizationRef = useRef({ digit: 'NONE', startTime: 0 })
  const cooldownUntilRef = useRef(0)
  const handLandmarkerRef = useRef(null)
  const animationFrameId = useRef(null)
  const isLooping = useRef(false)

  // 1. Menu Animations
  useLayoutEffect(() => {
    if (activeMode === null) {
      gsap.fromTo('.mode-card', 
        { opacity: 0, y: 50 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', delay: 0.2 }
      )
    }
  }, [activeMode])

  // 2. Setup Question when level or mode changes
  useEffect(() => {
    if (activeMode) {
      setCurrentQ(generateQuestion(activeMode, level))
    }
  }, [activeMode, level])

  // 3. AI & Camera Boot Logic (ONLY WHEN MODE CHANGES)
  useEffect(() => {
    if (activeMode) {
      setIsLoading(true)
      bootAIAndCamera()
    } else {
      // Shutdown when returning to menu
      isLooping.current = false
      if (animationFrameId.current) window.cancelAnimationFrame(animationFrameId.current)
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop())
        videoRef.current.srcObject = null
      }
    }
    
    // Cleanup on unmount
    return () => {
      isLooping.current = false
      if (animationFrameId.current) window.cancelAnimationFrame(animationFrameId.current)
    }
  }, [activeMode])

  const bootAIAndCamera = async () => {
    try {
      if (!handLandmarkerRef.current) {
        setLoadingStatus('FETCHING VISION TASKS WASM...')
        const visionData = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm")
        
        setLoadingStatus('DOWNLOADING HAND TRACKING MODEL (3MB)...')
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(visionData, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2 // Both hands tracking
        })
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Camera API not supported')
      
      setLoadingStatus('REQUESTING CAMERA ACCESS...')
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setLoadingStatus('STARTING VIDEO FEED...')
        videoRef.current.onloadeddata = () => {
          setIsLoading(false)
          isLooping.current = true
          startPredictionLoop()
        }
        videoRef.current.play().catch(e => console.error("Play prevented", e))
      }
    } catch (err) {
      console.error(err)
      setErrorMsg('Failed to initialize AI or access camera.')
    }
  }

  // 4. Gesture Detection & State Machine
  const countFingers = (multiHandLandmarks) => {
    let totalUpCount = 0;
    for (const landmarks of multiHandLandmarks) {
      if (landmarks[8].y < landmarks[6].y) totalUpCount++
      if (landmarks[12].y < landmarks[10].y) totalUpCount++
      if (landmarks[16].y < landmarks[14].y) totalUpCount++
      if (landmarks[20].y < landmarks[18].y) totalUpCount++
      
      const isRightHand = landmarks[17].x < landmarks[5].x;
      let isThumbUp = false
      if (isRightHand && landmarks[4].x > landmarks[3].x) isThumbUp = true
      if (!isRightHand && landmarks[4].x < landmarks[3].x) isThumbUp = true
      if (isThumbUp) totalUpCount++
    }
    return totalUpCount.toString();
  }

  const processGesture = (gesture) => {
    const now = performance.now()
    if (now < cooldownUntilRef.current) {
      setDetectedGesture('COOLDOWN...')
      return
    }

    if (gesture === 'NONE') {
      stabilizationRef.current.digit = 'NONE'
      setLockedDigit(null)
      setDetectedGesture('NONE')
      return
    }

    if (gesture !== stabilizationRef.current.digit) {
      stabilizationRef.current.digit = gesture;
      stabilizationRef.current.startTime = now;
      setLockedDigit(null);
      return;
    }

    const heldTime = now - stabilizationRef.current.startTime;

    if (heldTime > 300 && heldTime <= 1200) {
      setDetectedGesture(gesture)
      setLockedDigit(gesture)
    }

    // Auto-Submit
    if (heldTime > 1200) {
      setInputBuffer(prev => prev + gesture)
      setLockedDigit(null)
      stabilizationRef.current.digit = 'NONE'
      cooldownUntilRef.current = now + 1000;
    }
  }

  const startPredictionLoop = () => {
    let lastVideoTime = -1;
    
    const loop = () => {
      // Exit gracefully if looping was stopped or refs are missing
      if (!isLooping.current || !videoRef.current || !canvasRef.current || !handLandmarkerRef.current || !activeMode) return;
      
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      const ctx = canvasRef.current.getContext("2d");

      let startTimeMs = performance.now();
      if (lastVideoTime !== videoRef.current.currentTime) {
        lastVideoTime = videoRef.current.currentTime;
        const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        
        if (results.landmarks && results.landmarks.length > 0) {
          const gesture = countFingers(results.landmarks)
          processGesture(gesture)

          ctx.strokeStyle = '#00D4FF';
          ctx.lineWidth = 3;
          ctx.fillStyle = '#FFB347';

          results.landmarks.forEach(landmarks => {
            const connections = [
              [0, 1], [1, 2], [2, 3], [3, 4], 
              [0, 5], [5, 6], [6, 7], [7, 8], 
              [5, 9], [9, 10], [10, 11], [11, 12], 
              [9, 13], [13, 14], [14, 15], [15, 16], 
              [13, 17], [0, 17], [17, 18], [18, 19], [19, 20] 
            ]
            connections.forEach(([p1, p2]) => {
              ctx.beginPath();
              ctx.moveTo(landmarks[p1].x * canvasRef.current.width, landmarks[p1].y * canvasRef.current.height);
              ctx.lineTo(landmarks[p2].x * canvasRef.current.width, landmarks[p2].y * canvasRef.current.height);
              ctx.stroke();
            });
            landmarks.forEach(point => {
              ctx.beginPath();
              ctx.arc(point.x * canvasRef.current.width, point.y * canvasRef.current.height, 5, 0, 2 * Math.PI);
              ctx.fill();
            });
          });
        } else {
          processGesture('NONE')
        }
      }
      animationFrameId.current = window.requestAnimationFrame(loop);
    }
    loop()
  }

  // 6. Check Answer
  useEffect(() => {
    if (inputBuffer === '') return;
    
    if (inputBuffer === currentQ.ans) {
      setHeroMode(true)
      setTimeout(() => {
        setHeroMode(false)
        setInputBuffer('')
        setDetectedGesture('NONE')
        setLevel(l => l + 1)
      }, 3000)
    } else if (inputBuffer.length >= currentQ.ans.length && inputBuffer !== currentQ.ans) {
      setTimeout(() => setInputBuffer(''), 1000)
    }
  }, [inputBuffer, currentQ.ans])

  return (
    <div style={{ 
      width: '100vw', minHeight: '100vh', background: '#030305', 
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden'
    }}>
      {/* Navigation */}
      <nav style={{ position: 'fixed', top: 0, left: 0, width: '100%', padding: '30px 50px', zIndex: 100, display: 'flex', justifyContent: 'space-between' }}>
        <button 
          onClick={() => activeMode ? setActiveMode(null) : navigate('/select-path')} 
          style={{ background: 'transparent', color: 'rgba(255,255,255,0.5)', border: 'none', fontFamily: 'Sora', cursor: 'none' }}>
          ← {activeMode ? 'BACK TO MENU' : 'ABORT MISSION'}
        </button>
        {activeMode && (
          <div style={{ fontFamily: 'Bebas Neue', color: '#FFB347', fontSize: '24px', letterSpacing: '2px' }}>
            LEVEL {level}
          </div>
        )}
      </nav>

      {/* VIEW 1: SELECTION MENU */}
      {!activeMode && (
        <div style={{ width: '100%', maxWidth: '1000px', zIndex: 10 }}>
          <h1 style={{ fontFamily: 'Bebas Neue', fontSize: '80px', color: '#fff', textAlign: 'center', marginBottom: '40px' }}>
            WARRIORS ACADEMY
          </h1>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
            <ModeCard index={1} title="ADD THE BUNDLE" subtitle="ADDITION" color="#00FF88" onClick={() => { setLevel(1); setActiveMode('ADD') }} />
            <ModeCard index={2} title="DIFFERENTIATE" subtitle="SUBTRACTION" color="#FF6B6B" onClick={() => { setLevel(1); setActiveMode('SUBTRACT') }} />
            <ModeCard index={3} title="CRISS CROSS" subtitle="MULTIPLICATION" color="#FFB347" onClick={() => { setLevel(1); setActiveMode('MULTIPLY') }} />
            <ModeCard index={4} title="DIVIDE AND RULE" subtitle="DIVISION" color="#00D4FF" onClick={() => { setLevel(1); setActiveMode('DIVIDE') }} />
          </div>
        </div>
      )}

      {/* VIEW 2: CAMERA ARENA */}
      {activeMode && (
        <div style={{ zIndex: 10, textAlign: 'center', width: '100%' }}>
          
          <div style={{ opacity: heroMode ? 0 : 1, transition: 'opacity 0.5s ease', pointerEvents: heroMode ? 'none' : 'auto' }}>
            <h2 style={{ fontFamily: 'Sora', color: '#00D4FF', letterSpacing: '4px', marginBottom: '10px' }}>
              {activeMode === 'ADD' && 'ADD THE BUNDLE'}
              {activeMode === 'SUBTRACT' && 'DIFFERENTIATE'}
              {activeMode === 'MULTIPLY' && 'CRISS CROSS'}
              {activeMode === 'DIVIDE' && 'DIVIDE AND RULE'}
            </h2>
            <h1 style={{ fontFamily: 'Bebas Neue', fontSize: '120px', color: '#fff', marginBottom: '10px', lineHeight: 1 }}>
              {currentQ.n1} {currentQ.op} {currentQ.n2} = ?
            </h1>
            <p style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.6)', fontSize: '14px', maxWidth: '600px', margin: '0 auto 30px auto' }}>
              Hold a number (0-10) steadily to <strong>Auto-Submit!</strong> <br/>
              (e.g., For 15: Hold 1 until it submits, then hold 5 until it submits)
            </p>

            <div style={{ position: 'relative', width: '640px', height: '480px', margin: '0 auto', borderRadius: '24px', overflow: 'hidden', border: '2px solid rgba(255,255,255,0.1)' }}>
              {isLoading && !errorMsg && (
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFB347', fontFamily: 'Sora', textAlign: 'center', padding: '20px', zIndex: 20 }}>
                  {loadingStatus}
                </div>
              )}
              {errorMsg && (
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#111', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FF6B6B', fontFamily: 'Sora', padding: '40px', textAlign: 'center', zIndex: 20 }}>
                  <span style={{ fontSize: '24px', marginBottom: '10px' }}>⚠️ ERROR</span>
                  <span>{errorMsg}</span>
                </div>
              )}
              
              <video ref={videoRef} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} autoPlay playsInline muted />
              <canvas ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', pointerEvents: 'none' }} />
              
              <div style={{ position: 'absolute', top: '20px', left: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ background: 'rgba(0,0,0,0.8)', padding: '10px 20px', borderRadius: '12px', backdropFilter: 'blur(10px)' }}>
                  <span style={{ fontFamily: 'Bebas Neue', color: detectedGesture === 'COOLDOWN...' ? '#FF6B6B' : '#00D4FF', fontSize: '24px' }}>
                    READING: {detectedGesture}
                  </span>
                </div>
                {lockedDigit && (
                  <div style={{ background: 'rgba(0,212,255,0.2)', border: '1px solid #00D4FF', padding: '10px 20px', borderRadius: '12px', backdropFilter: 'blur(10px)', animation: 'pulse 1s infinite' }}>
                    <span style={{ fontFamily: 'Sora', color: '#00D4FF', fontSize: '14px', fontWeight: 'bold' }}>
                      LOCKED: {lockedDigit} (HOLD TO AUTO-SUBMIT...)
                    </span>
                  </div>
                )}
              </div>

              <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
                <button 
                  onClick={() => setInputBuffer('')}
                  style={{ background: 'rgba(255,0,0,0.3)', border: '1px solid #ff4444', color: '#fff', fontFamily: 'Sora', padding: '8px 16px', borderRadius: '8px', cursor: 'none' }}>
                  CLEAR INPUT
                </button>
              </div>

              <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(255,255,255,0.1)', padding: '15px 40px', borderRadius: '50px', backdropFilter: 'blur(20px)', display: 'flex', gap: '20px', alignItems: 'center', border: '1px solid rgba(255,255,255,0.2)' }}>
                <span style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.5)', fontSize: '16px', letterSpacing: '2px' }}>INPUT BUFFER</span>
                <span style={{ fontFamily: 'Bebas Neue', color: '#FFB347', fontSize: '48px', letterSpacing: '8px', lineHeight: 0.8 }}>
                  {inputBuffer || '_'}
                </span>
              </div>
            </div>
          </div>

          <div className="hero-text" style={{ 
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            pointerEvents: 'none', display: heroMode ? 'flex' : 'none',
            flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 100
          }}>
            <h1 style={{ fontFamily: 'Bebas Neue', fontSize: '160px', color: '#00FF88', textShadow: '0 0 40px rgba(0,255,136,0.4)', margin: 0, lineHeight: 1 }}>
              YAYYY!
            </h1>
            <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '80px', color: '#fff', margin: 0 }}>
              CORRECT: {currentQ.ans}
            </h2>
            <p style={{ fontFamily: 'Sora', color: '#00D4FF', fontSize: '20px', marginTop: '20px' }}>
              PREPARING NEXT TARGET...
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
