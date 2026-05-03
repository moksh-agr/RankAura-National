import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import gsap from 'gsap'

// --- HELPER: Count Raised Fingers ---
// Distance-based robust finger state check (Rotation Invariant)
const getFingerStates = (landmarks) => {
  const wrist = landmarks[0];
  const isUp = (tipIdx, pipIdx) => {
    const tip = landmarks[tipIdx];
    const pip = landmarks[pipIdx];
    // Distance from wrist to tip vs wrist to PIP
    const dTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
    const dPip = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);
    return dTip > dPip;
  };
  return {
    thumb: isUp(4, 2),
    index: isUp(8, 6),
    middle: isUp(12, 10),
    ring: isUp(16, 14),
    pinky: isUp(20, 18),
  }
}

const COLORS = ['#FF47A3', '#00D4FF', '#FFB347', '#00FF66', '#FFFFFF'];

export default function Artists() {
  const navigate = useNavigate()
  
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const drawCtxRef = useRef(null) // Persistent canvas for actual drawn lines
  const displayCtxRef = useRef(null) // Display canvas (combines drawn lines + UI overlay)
  const displayCanvasRef = useRef(null)
  
  const landmarkerRef = useRef(null)
  const requestRef = useRef(null)
  const lastVideoTimeRef = useRef(-1)
  const wheelCenterRef = useRef(null)
  const lastHandRef = useRef(null) // Cache last known hand data for inter-frame drawing
  
  const [isLoaded, setIsLoaded] = useState(false)
  const [selectedColor, setSelectedColor] = useState(COLORS[0])
  const [mode, setMode] = useState('DRAW')
  const [uploadedImage, setUploadedImage] = useState(null)
  
  const lastDrawPoint = useRef(null)
  const selectedColorRef = useRef(COLORS[0]) // Ref mirror for use inside rAF without re-creating callback

  useEffect(() => {
    let active = true

    const initMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        )
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        })
        if (!active) return
        landmarkerRef.current = landmarker

        // Init webcam at 60fps for maximum tracking responsiveness
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: 1280, height: 720, frameRate: { ideal: 60 } } 
        })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play()
            setIsLoaded(true)
          }
        }
      } catch (err) {
        console.error("MediaPipe initialization failed:", err)
      }
    }

    initMediaPipe()

    return () => {
      active = false
      if (requestRef.current) cancelAnimationFrame(requestRef.current)
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      }
      if (landmarkerRef.current) {
        landmarkerRef.current.close()
      }
    }
  }, [])

  // Initialize hidden drawing canvas once display canvas is mounted
  useEffect(() => {
    if (displayCanvasRef.current) {
      displayCtxRef.current = displayCanvasRef.current.getContext('2d')
      
      // Create hidden persistent canvas for drawing strokes
      const hiddenCanvas = document.createElement('canvas')
      hiddenCanvas.width = displayCanvasRef.current.width
      hiddenCanvas.height = displayCanvasRef.current.height
      drawCtxRef.current = hiddenCanvas.getContext('2d')
      // Flip context horizontally because webcam is mirrored
      drawCtxRef.current.translate(hiddenCanvas.width, 0)
      drawCtxRef.current.scale(-1, 1)
      drawCtxRef.current.lineCap = 'round'
      drawCtxRef.current.lineJoin = 'round'
      
      canvasRef.current = hiddenCanvas
    }
  }, [])

  // Keep the ref in sync with state so the rAF callback always has the latest color
  useEffect(() => { selectedColorRef.current = selectedColor }, [selectedColor])

  const renderLoop = useCallback(() => {
    if (!videoRef.current || !landmarkerRef.current || !displayCanvasRef.current || !displayCtxRef.current || !drawCtxRef.current) {
      requestRef.current = requestAnimationFrame(renderLoop)
      return
    }

    const video = videoRef.current
    const displayCanvas = displayCanvasRef.current
    const displayCtx = displayCtxRef.current
    const drawCtx = drawCtxRef.current
    const currentColor = selectedColorRef.current

    // Run MediaPipe detection ONLY on new video frames
    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime
      const results = landmarkerRef.current.detectForVideo(video, performance.now())
      if (results.landmarks && results.landmarks.length > 0) {
        lastHandRef.current = results.landmarks[0]
      } else {
        lastHandRef.current = null
        lastDrawPoint.current = null
      }
    }

    // --- RENDER EVERY FRAME (even between video frames) using cached hand data ---
    // 1. Clear display
    displayCtx.clearRect(0, 0, displayCanvas.width, displayCanvas.height)

    // 2. Draw webcam feed (mirrored)
    displayCtx.save()
    displayCtx.translate(displayCanvas.width, 0)
    displayCtx.scale(-1, 1)
    displayCtx.drawImage(video, 0, 0, displayCanvas.width, displayCanvas.height)
    displayCtx.restore()

    // 3. Draw uploaded image if exists
    if (uploadedImage) {
      const canvasRatio = displayCanvas.width / displayCanvas.height
      const imgRatio = uploadedImage.width / uploadedImage.height
      let drawWidth, drawHeight, offsetX, offsetY
      if (imgRatio > canvasRatio) {
        drawHeight = displayCanvas.height
        drawWidth = uploadedImage.width * (displayCanvas.height / uploadedImage.height)
        offsetX = (displayCanvas.width - drawWidth) / 2
        offsetY = 0
      } else {
        drawWidth = displayCanvas.width
        drawHeight = uploadedImage.height * (displayCanvas.width / uploadedImage.width)
        offsetX = 0
        offsetY = (displayCanvas.height - drawHeight) / 2
      }
      displayCtx.drawImage(uploadedImage, offsetX, offsetY, drawWidth, drawHeight)
    }

    // 4. Draw persistent canvas
    displayCtx.drawImage(canvasRef.current, 0, 0)

    // 5. Process hand gestures
    const hand = lastHandRef.current
    if (hand) {
      const states = getFingerStates(hand)
      const mainFingersUp = (states.index ? 1 : 0) + (states.middle ? 1 : 0) + (states.ring ? 1 : 0) + (states.pinky ? 1 : 0)
      
      const rawX = hand[8].x * displayCanvas.width
      const rawY = hand[8].y * displayCanvas.height

      // --- PRIORITY-BASED GESTURE ENGINE ---
      // ERASE (highest priority): All 4 main fingers + thumb
      if (mainFingersUp >= 4 && states.thumb) {
        setMode('ERASE')
        const palmRawX = hand[9].x * displayCanvas.width
        const palmRawY = hand[9].y * displayCanvas.height
        
        drawCtx.save()
        drawCtx.globalCompositeOperation = 'destination-out'
        drawCtx.beginPath()
        drawCtx.arc(palmRawX, palmRawY, 60, 0, Math.PI * 2)
        drawCtx.fill()
        drawCtx.restore()
        
        lastDrawPoint.current = null
        
        const mirroredPalmX = (1 - hand[9].x) * displayCanvas.width
        displayCtx.beginPath()
        displayCtx.arc(mirroredPalmX, palmRawY, 60, 0, Math.PI * 2)
        displayCtx.fillStyle = 'rgba(255, 255, 255, 0.9)'
        displayCtx.fill()
        displayCtx.strokeStyle = '#ff4444'
        displayCtx.lineWidth = 4
        displayCtx.stroke()

      // COLOR WHEEL: Exactly 3 main fingers, pinky DOWN
      } else if (mainFingersUp === 3 && states.index && states.middle && states.ring && !states.pinky) {
        setMode('COLOR')
        lastDrawPoint.current = null
        
        const centerX = displayCanvas.width / 2
        const centerY = displayCanvas.height / 2
        
        displayCtx.save()
        const radius = 220
        
        if (displayCtx.createConicGradient) {
          const gradient = displayCtx.createConicGradient(0, centerX, centerY)
          gradient.addColorStop(0, '#f00')
          gradient.addColorStop(1/6, '#ff0')
          gradient.addColorStop(2/6, '#0f0')
          gradient.addColorStop(3/6, '#0ff')
          gradient.addColorStop(4/6, '#00f')
          gradient.addColorStop(5/6, '#f0f')
          gradient.addColorStop(1, '#f00')
          displayCtx.beginPath()
          displayCtx.arc(centerX, centerY, radius, 0, Math.PI * 2)
          displayCtx.fillStyle = gradient
          displayCtx.fill()
        } else {
          for (let angle = 0; angle < 360; angle += 0.5) {
            displayCtx.beginPath()
            displayCtx.moveTo(centerX, centerY)
            displayCtx.arc(centerX, centerY, radius, (angle * Math.PI) / 180, ((angle + 1) * Math.PI) / 180)
            displayCtx.fillStyle = `hsl(${angle}, 100%, 50%)`
            displayCtx.fill()
          }
        }
        
        displayCtx.beginPath()
        displayCtx.arc(centerX, centerY, radius * 0.4, 0, Math.PI * 2)
        displayCtx.fillStyle = '#000'
        displayCtx.fill()
        
        displayCtx.beginPath()
        displayCtx.arc(centerX, centerY, radius, 0, Math.PI * 2)
        displayCtx.strokeStyle = 'rgba(255,255,255,0.8)'
        displayCtx.lineWidth = 4
        displayCtx.stroke()
        
        const mirroredTipX = (1 - hand[8].x) * displayCanvas.width
        const dx = mirroredTipX - centerX
        const dy = rawY - centerY
        const angleRad = Math.atan2(dy, dx)
        let angleDeg = (angleRad * 180) / Math.PI
        if (angleDeg < 0) angleDeg += 360
        const selectedHue = Math.floor(angleDeg)
        const newColor = `hsl(${selectedHue}, 100%, 50%)`
        setSelectedColor(newColor)
        
        displayCtx.restore()
        
        displayCtx.beginPath()
        displayCtx.arc(mirroredTipX, rawY, 15, 0, Math.PI * 2)
        displayCtx.fillStyle = '#fff'
        displayCtx.fill()
        displayCtx.strokeStyle = newColor
        displayCtx.lineWidth = 4
        displayCtx.stroke()

      // DRAW (generous catch-all): As long as index finger is UP, we draw.
      } else if (states.index) {
        setMode('DRAW')
        
        const palmSize = Math.hypot((hand[9].x - hand[0].x) * displayCanvas.width, (hand[9].y - hand[0].y) * displayCanvas.height)
        const dynamicThickness = Math.max(4, Math.min(80, palmSize / 4))
        
        if (lastDrawPoint.current) {
          drawCtx.strokeStyle = currentColor
          drawCtx.lineWidth = dynamicThickness
          drawCtx.lineCap = 'round'
          drawCtx.lineJoin = 'round'
          drawCtx.shadowColor = 'transparent'
          drawCtx.shadowBlur = 0
          
          drawCtx.beginPath()
          drawCtx.moveTo(lastDrawPoint.current.x, lastDrawPoint.current.y)
          drawCtx.lineTo(rawX, rawY)
          drawCtx.stroke()
          
          lastDrawPoint.current = { x: rawX, y: rawY }
        } else {
          lastDrawPoint.current = { x: rawX, y: rawY }
        }
        
        const mirroredTipX = (1 - hand[8].x) * displayCanvas.width
        displayCtx.beginPath()
        displayCtx.arc(mirroredTipX, rawY, Math.max(5, dynamicThickness / 2), 0, Math.PI * 2)
        displayCtx.fillStyle = currentColor
        displayCtx.fill()

      } else {
        setMode('IDLE')
        lastDrawPoint.current = null
      }
    } else {
      lastDrawPoint.current = null
      setMode('IDLE')
    }

    requestRef.current = requestAnimationFrame(renderLoop)
  }, [uploadedImage]) // Minimal deps - color is read from ref

  useEffect(() => {
    if (isLoaded) {
      requestRef.current = requestAnimationFrame(renderLoop)
    }
    return () => cancelAnimationFrame(requestRef.current)
  }, [isLoaded, renderLoop])

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Use URL.createObjectURL for absolute instant loading (0ms delay) compared to FileReader base64 stringification
      const imgUrl = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        setUploadedImage(img)
        URL.revokeObjectURL(imgUrl) // Clean up memory immediately
      }
      img.src = imgUrl
    }
  }

  return (
    <div style={{
      width: '100vw', height: '100vh', background: '#030305',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden'
    }}>
      {/* Hidden Video Feed for ML */}
      <video 
        ref={videoRef} 
        style={{ display: 'none' }} 
        playsInline 
      />

      {/* Navigation */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, width: '100%', 
        padding: '30px 50px', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', zIndex: 100, background: 'rgba(3,3,5,0.8)', backdropFilter: 'blur(20px)'
      }}>
        <span 
          className="magnetic"
          onClick={() => navigate('/select-path')}
          style={{ fontFamily: 'Bebas Neue', fontSize: '24px', color: '#fff', letterSpacing: '4px', cursor: 'pointer' }}>
          ← ABORT MISSION
        </span>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <span style={{ fontFamily: 'Sora', fontSize: '14px', color: '#FF47A3', letterSpacing: '2px', fontWeight: 600 }}>
            CURRENT COLOR:
          </span>
          <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: selectedColor, boxShadow: `0 0 15px ${selectedColor}` }} />
        </div>
      </nav>

      {/* Main Canvas Container */}
      <div style={{ position: 'relative', width: '1280px', height: '720px', borderRadius: '24px', overflow: 'hidden', boxShadow: `0 0 50px ${selectedColor}40` }}>
        <canvas
          ref={displayCanvasRef}
          width={1280}
          height={720}
          style={{ width: '100%', height: '100%' }}
        />
        
        {!isLoaded && (
          <div style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(3,3,5,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Bebas Neue', fontSize: '48px', color: '#FF47A3', letterSpacing: '4px'
          }}>
            INITIALIZING CREATIVE ENGINE...
          </div>
        )}
      </div>

      {/* HUD Info */}
      <div style={{
        position: 'absolute', bottom: '40px', left: '50%', transform: 'translateX(-50%)',
        display: 'flex', gap: '40px', background: 'rgba(255,255,255,0.05)', padding: '20px 40px',
        borderRadius: '50px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
          <span style={{ fontFamily: 'Bebas Neue', fontSize: '24px', color: mode === 'DRAW' ? '#FF47A3' : '#fff' }}>1 FINGER</span>
          <span style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>DRAW</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
          <span style={{ fontFamily: 'Bebas Neue', fontSize: '24px', color: mode === 'COLOR' ? '#FF47A3' : '#fff' }}>3 FINGERS</span>
          <span style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>COLOR WHEEL</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
          <span style={{ fontFamily: 'Bebas Neue', fontSize: '24px', color: mode === 'ERASE' ? '#FF47A3' : '#fff' }}>5 FINGERS</span>
          <span style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>ERASE ALL</span>
        </div>
      </div>

      {/* Upload Image Button (Bottom Left) */}
      <div style={{ position: 'absolute', bottom: '40px', left: '40px', zIndex: 10 }}>
        <input 
          type="file" 
          accept="image/*" 
          id="image-upload" 
          style={{ display: 'none' }} 
          onChange={handleImageUpload} 
        />
        <label htmlFor="image-upload" style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          background: 'rgba(255,255,255,0.1)', padding: '15px 30px',
          borderRadius: '50px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)',
          color: '#fff', fontFamily: 'Sora', fontSize: '14px', letterSpacing: '1px', cursor: 'pointer',
          transition: 'all 0.3s ease', boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; e.currentTarget.style.transform = 'translateY(-5px)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateY(0)' }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          UPLOAD FROM PHOTOS
        </label>
      </div>

    </div>
  )
}
