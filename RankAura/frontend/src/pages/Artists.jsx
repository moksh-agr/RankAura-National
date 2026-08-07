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
  const [mode, setMode] = useState('IDLE') // Start with IDLE
  const [uploadedImage, setUploadedImage] = useState(null)
  
  const lastDrawPoint = useRef(null)
  const selectedColorRef = useRef(COLORS[0]) // Ref mirror for use inside rAF without re-creating callback
  
  // High-performance state tracking refs to throttle React renders
  const streamWidthRef = useRef(1920)
  const streamHeightRef = useRef(1080)
  const currentModeRef = useRef('IDLE')
  const currentColorRef = useRef(COLORS[0])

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

        // Request 1080p high definition webcam stream (falling back to standard video if constraints are not supported)
        let stream
        try {
          stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: 'user', 
              width: { ideal: 1920 }, 
              height: { ideal: 1080 },
              frameRate: { ideal: 60 } 
            } 
          })
        } catch (e) {
          console.warn("HD getUserMedia failed, trying default fallback:", e)
          stream = await navigator.mediaDevices.getUserMedia({ 
            video: true 
          })
        }

        // Recover exact settings from the stream track immediately
        const track = stream ? stream.getVideoTracks()[0] : null
        const settings = track ? track.getSettings() : {}
        streamWidthRef.current = settings.width || 1280
        streamHeightRef.current = settings.height || 720

        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play().catch(err => console.error("Video play failed:", err))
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

  // Initialize canvases & handle dynamic window resizing
  useEffect(() => {
    if (!displayCanvasRef.current) return

    const initCanvases = () => {
      const w = window.innerWidth
      const h = window.innerHeight

      displayCanvasRef.current.width = w
      displayCanvasRef.current.height = h
      displayCtxRef.current = displayCanvasRef.current.getContext('2d')

      // Create or resize hidden persistent canvas
      if (!canvasRef.current) {
        const hiddenCanvas = document.createElement('canvas')
        hiddenCanvas.width = w
        hiddenCanvas.height = h
        const drawCtx = hiddenCanvas.getContext('2d')
        drawCtx.translate(w, 0)
        drawCtx.scale(-1, 1)
        drawCtx.lineCap = 'round'
        drawCtx.lineJoin = 'round'
        drawCtxRef.current = drawCtx
        canvasRef.current = hiddenCanvas
      } else {
        // Save current drawings
        const tempCanvas = document.createElement('canvas')
        tempCanvas.width = canvasRef.current.width
        tempCanvas.height = canvasRef.current.height
        const tempCtx = tempCanvas.getContext('2d')
        tempCtx.drawImage(canvasRef.current, 0, 0)

        // Resize and reset transform
        canvasRef.current.width = w
        canvasRef.current.height = h
        const drawCtx = canvasRef.current.getContext('2d')
        drawCtx.setTransform(1, 0, 0, 1, 0, 0)
        drawCtx.translate(w, 0)
        drawCtx.scale(-1, 1)
        drawCtx.lineCap = 'round'
        drawCtx.lineJoin = 'round'
        drawCtxRef.current = drawCtx

        // Redraw persistent strokes
        drawCtx.save()
        drawCtx.setTransform(1, 0, 0, 1, 0, 0)
        drawCtx.drawImage(tempCanvas, 0, 0, w, h)
        drawCtx.restore()
      }
    }

    initCanvases()

    const handleResize = () => {
      initCanvases()
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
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

    // Video aspect ratio cover calculation
    const videoWidth = video.videoWidth || streamWidthRef.current || 1280
    const videoHeight = video.videoHeight || streamHeightRef.current || 720
    const canvasWidth = displayCanvas.width
    const canvasHeight = displayCanvas.height

    const videoRatio = videoWidth / videoHeight
    const canvasRatio = canvasWidth / canvasHeight

    let drawWidth, drawHeight, xOffset, yOffset
    if (canvasRatio > videoRatio) {
      drawWidth = canvasWidth
      drawHeight = canvasWidth / videoRatio
      xOffset = 0
      yOffset = (canvasHeight - drawHeight) / 2
    } else {
      drawWidth = canvasHeight * videoRatio
      drawHeight = canvasHeight
      xOffset = (canvasWidth - drawWidth) / 2
      yOffset = 0
    }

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
    displayCtx.clearRect(0, 0, canvasWidth, canvasHeight)

    // 2. Draw webcam feed (mirrored and cover fit to prevent compression)
    displayCtx.save()
    displayCtx.translate(canvasWidth, 0)
    displayCtx.scale(-1, 1)
    displayCtx.drawImage(video, xOffset, yOffset, drawWidth, drawHeight)
    displayCtx.restore()

    // 3. Draw uploaded image if exists
    if (uploadedImage) {
      const imgRatio = uploadedImage.width / uploadedImage.height
      let imgDrawWidth, imgDrawHeight, imgOffsetX, imgOffsetY
      if (imgRatio > canvasRatio) {
        imgDrawHeight = canvasHeight
        imgDrawWidth = uploadedImage.width * (canvasHeight / uploadedImage.height)
        imgOffsetX = (canvasWidth - imgDrawWidth) / 2
        imgOffsetY = 0
      } else {
        imgDrawWidth = canvasWidth
        imgDrawHeight = uploadedImage.height * (canvasWidth / uploadedImage.width)
        imgOffsetX = 0
        imgOffsetY = (canvasHeight - imgDrawHeight) / 2
      }
      displayCtx.drawImage(uploadedImage, imgOffsetX, imgOffsetY, imgDrawWidth, imgDrawHeight)
    }

    // 4. Draw persistent canvas
    displayCtx.drawImage(canvasRef.current, 0, 0)

    // 5. Process hand gestures
    const hand = lastHandRef.current
    if (hand) {
      const states = getFingerStates(hand)
      const mainFingersUp = (states.index ? 1 : 0) + (states.middle ? 1 : 0) + (states.ring ? 1 : 0) + (states.pinky ? 1 : 0)
      
      // Map hand landmarks from video coordinates to cover fit canvas space
      const rawX = xOffset + hand[8].x * drawWidth
      const rawY = yOffset + hand[8].y * drawHeight

      // --- PRIORITY-BASED GESTURE ENGINE ---
      // ERASE (highest priority): All 4 main fingers + thumb
      if (mainFingersUp >= 4 && states.thumb) {
        if (currentModeRef.current !== 'ERASE') {
          currentModeRef.current = 'ERASE'
          setMode('ERASE')
        }
        const palmRawX = xOffset + hand[9].x * drawWidth
        const palmRawY = yOffset + hand[9].y * drawHeight
        
        drawCtx.save()
        drawCtx.globalCompositeOperation = 'destination-out'
        drawCtx.beginPath()
        drawCtx.arc(palmRawX, palmRawY, 60, 0, Math.PI * 2)
        drawCtx.fill()
        drawCtx.restore()
        
        lastDrawPoint.current = null
        
        const mirroredPalmX = canvasWidth - palmRawX
        displayCtx.beginPath()
        displayCtx.arc(mirroredPalmX, palmRawY, 60, 0, Math.PI * 2)
        displayCtx.fillStyle = 'rgba(255, 255, 255, 0.9)'
        displayCtx.fill()
        displayCtx.strokeStyle = '#ff4444'
        displayCtx.lineWidth = 4
        displayCtx.stroke()

      // COLOR WHEEL: Exactly 3 main fingers, pinky DOWN
      } else if (mainFingersUp === 3 && states.index && states.middle && states.ring && !states.pinky) {
        if (currentModeRef.current !== 'COLOR') {
          currentModeRef.current = 'COLOR'
          setMode('COLOR')
        }
        lastDrawPoint.current = null
        
        const centerX = canvasWidth / 2
        const centerY = canvasHeight / 2
        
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
          // Optimized step angle to prevent major browser lag on fallback
          for (let angle = 0; angle < 360; angle += 2) {
            displayCtx.beginPath()
            displayCtx.moveTo(centerX, centerY)
            displayCtx.arc(centerX, centerY, radius, (angle * Math.PI) / 180, ((angle + 2) * Math.PI) / 180)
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
        
        const mirroredTipX = canvasWidth - rawX
        const dx = mirroredTipX - centerX
        const dy = rawY - centerY
        const angleRad = Math.atan2(dy, dx)
        let angleDeg = (angleRad * 180) / Math.PI
        if (angleDeg < 0) angleDeg += 360
        const selectedHue = Math.floor(angleDeg)
        const newColor = `hsl(${selectedHue}, 100%, 50%)`
        
        if (currentColorRef.current !== newColor) {
          currentColorRef.current = newColor
          setSelectedColor(newColor)
        }
        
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
        if (currentModeRef.current !== 'DRAW') {
          currentModeRef.current = 'DRAW'
          setMode('DRAW')
        }
        
        const palmX0 = xOffset + hand[0].x * drawWidth
        const palmY0 = yOffset + hand[0].y * drawHeight
        const palmX9 = xOffset + hand[9].x * drawWidth
        const palmY9 = yOffset + hand[9].y * drawHeight
        const palmSize = Math.hypot(palmX9 - palmX0, palmY9 - palmY0)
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
        
        const mirroredTipX = canvasWidth - rawX
        displayCtx.beginPath()
        displayCtx.arc(mirroredTipX, rawY, Math.max(5, dynamicThickness / 2), 0, Math.PI * 2)
        displayCtx.fillStyle = currentColor
        displayCtx.fill()

      } else {
        if (currentModeRef.current !== 'IDLE') {
          currentModeRef.current = 'IDLE'
          setMode('IDLE')
        }
        lastDrawPoint.current = null
      }
    } else {
      lastDrawPoint.current = null
      if (currentModeRef.current !== 'IDLE') {
        currentModeRef.current = 'IDLE'
        setMode('IDLE')
      }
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
        style={{ 
          position: 'absolute',
          width: '1px',
          height: '1px',
          opacity: 0,
          pointerEvents: 'none'
        }} 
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
      <div style={{ 
        position: 'absolute', 
        top: 0, 
        left: 0, 
        width: '100vw', 
        height: '100vh', 
        overflow: 'hidden',
        zIndex: 1
      }}>
        <canvas
          ref={displayCanvasRef}
          width={window.innerWidth}
          height={window.innerHeight}
          style={{ width: '100%', height: '100%' }}
        />
        
        {!isLoaded && (
          <div style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(3,3,5,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Bebas Neue', fontSize: '48px', color: '#FF47A3', letterSpacing: '4px',
            zIndex: 2
          }}>
            INITIALIZING CREATIVE ENGINE...
          </div>
        )}
      </div>

      {/* HUD Info */}
      <div style={{
        position: 'absolute', bottom: '40px', left: '50%', transform: 'translateX(-50%)',
        display: 'flex', gap: '40px', background: 'rgba(255,255,255,0.05)', padding: '20px 40px',
        borderRadius: '50px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)',
        zIndex: 10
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

