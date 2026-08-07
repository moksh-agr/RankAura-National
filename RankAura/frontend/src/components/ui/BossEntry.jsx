import { useEffect, useRef, useState, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

// --- WebGL Particle Sphere Component ---
function ParticleSphere({ expansionRef, onExplode }) {
  const pointsRef = useRef()
  const materialRef = useRef()
  
  // Generate a sphere of 5000 particles
  const count = 5000
  const [positions, initialPositions] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const initPos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      // Random point on a sphere
      const r = 2
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos((Math.random() * 2) - 1)
      const x = r * Math.sin(phi) * Math.cos(theta)
      const y = r * Math.sin(phi) * Math.sin(theta)
      const z = r * Math.cos(phi)
      
      pos[i * 3] = x
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = z
      initPos[i * 3] = x
      initPos[i * 3 + 1] = y
      initPos[i * 3 + 2] = z
    }
    return [pos, initPos]
  }, [])

  const exploded = useRef(false)

  useFrame((state, delta) => {
    if (!pointsRef.current) return
    
    // Base rotation
    pointsRef.current.rotation.y += delta * 0.2
    pointsRef.current.rotation.x += delta * 0.1

    const exp = expansionRef.current

    // Trigger explode sequence if fully expanded
    if (exp > 0.9 && !exploded.current) {
      exploded.current = true
      onExplode()
      gsap.to(materialRef.current, { size: 0, duration: 1, ease: "power2.in" })
    }

    if (!exploded.current) {
      // Scale based on expansion (0 to 1)
      const targetScale = 1 + (exp * 3) // Scales up to 4x normal size
      pointsRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1)
      
      // Color shifts based on expansion (Blue -> Orange)
      const color = new THREE.Color('#00D4FF')
      color.lerp(new THREE.Color('#FFB347'), exp)
      materialRef.current.color = color
    }
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute 
          attach="attributes-position" 
          count={positions.length / 3} 
          array={positions} 
          itemSize={3} 
        />
      </bufferGeometry>
      <pointsMaterial 
        ref={materialRef}
        size={0.05} 
        color="#00D4FF" 
        transparent 
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  )
}

// --- Main Overlay Component ---
export default function BossEntry() {
  // Phases: BRANDING -> INIT_CAMERA -> PARTICLES -> SUCCESS -> DONE
  const [phase, setPhase] = useState('BRANDING')
  
  const containerRef = useRef(null)
  const textRef = useRef(null)
  const videoRef = useRef(null)
  
  const handLandmarkerRef = useRef(null)
  const expansionRef = useRef(0)
  const animationFrameId = useRef(null)
  const lastVideoTime = useRef(-1)

  // 1. Initial Branding Animation & Background MediaPipe Load
  useEffect(() => {
    if (phase !== 'BRANDING') return;

    const chars = textRef.current.querySelectorAll('.loader-char')
    const tl = gsap.timeline({
      onComplete: () => {
        setPhase('INIT_CAMERA')
      }
    })

    // Fade in and assemble "RANKAURA"
    tl.fromTo(chars, 
      { opacity: 0, scale: 2, filter: 'blur(20px)' },
      { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.5, stagger: 0.1, ease: 'power4.out' }
    )
    tl.to({}, { duration: 0.5 })
    
    // Zoom through the text
    tl.to(textRef.current, {
      scale: 100, opacity: 0, duration: 1.2, ease: 'power3.in'
    })

    // Preload MediaPipe in background
    const loadAI = async () => {
      try {
        const visionData = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(visionData, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
      } catch (err) {
        console.error("Failed to preload AI:", err)
      }
    }
    loadAI()

  }, [phase])

  // 2. Camera Access & Particle Boot
  useEffect(() => {
    if (phase !== 'INIT_CAMERA') return;

    let cleared = false

    const bootCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.onloadeddata = () => {
            setPhase('PARTICLES')
            predictWebcam()
          }
          videoRef.current.play().catch(e => console.error(e))
        }
      } catch (err) {
        console.error("Camera access denied", err)
        // If camera fails, skip to app to prevent lock
        setPhase('DONE') 
      }
    }
    
    // Give AI a moment to finish loading if it hasn't
    const checkAI = setInterval(() => {
      if (handLandmarkerRef.current && !cleared) {
        cleared = true
        clearInterval(checkAI)
        bootCamera()
      }
    }, 200)

    // SAFETY TIMEOUT: If MediaPipe takes too long (CDN failure, slow network),
    // skip to DONE after 5 seconds to prevent the app from being stuck forever
    const safetyTimeout = setTimeout(() => {
      if (!cleared) {
        cleared = true
        clearInterval(checkAI)
        console.warn('MediaPipe load timed out, skipping BossEntry')
        setPhase('DONE')
      }
    }, 5000)

    return () => {
      cleared = true
      clearInterval(checkAI)
      clearTimeout(safetyTimeout)
    }
  }, [phase])

  // Hand Tracking Loop
  const predictWebcam = () => {
    if (!videoRef.current || !handLandmarkerRef.current) return;
    
    let startTimeMs = performance.now();
    if (lastVideoTime.current !== videoRef.current.currentTime) {
      lastVideoTime.current = videoRef.current.currentTime;
      const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

      if (results.landmarks && results.landmarks.length > 0) {
        const landmarks = results.landmarks[0]
        
        // Calculate expansion (Fist vs Open Hand)
        // Measure average distance from wrist (0) to fingertips (8, 12, 16, 20)
        const wrist = landmarks[0]
        let totalDist = 0
        const tips = [8, 12, 16, 20]
        tips.forEach(tip => {
          const dx = landmarks[tip].x - wrist.x
          const dy = landmarks[tip].y - wrist.y
          totalDist += Math.sqrt(dx*dx + dy*dy)
        })
        const avgDist = totalDist / 4

        // Map typical distances: closed fist ~0.2, open hand ~0.5
        let mapped = (avgDist - 0.2) / 0.35
        mapped = Math.max(0, Math.min(1, mapped)) // clamp 0-1
        
        // Smoothly interpolate the ref value
        expansionRef.current += (mapped - expansionRef.current) * 0.2
      } else {
        // If no hand, slowly contract
        expansionRef.current += (0 - expansionRef.current) * 0.05
      }
    }
    animationFrameId.current = window.requestAnimationFrame(predictWebcam)
  }

  // Cleanup Loop
  useEffect(() => {
    return () => {
      if (animationFrameId.current) window.cancelAnimationFrame(animationFrameId.current)
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      }
    }
  }, [])

  const handleExplode = () => {
    setPhase('SUCCESS')
    // Reveal text and then finish
    gsap.fromTo('.success-text', 
      { scale: 0.5, opacity: 0, filter: 'blur(20px)' },
      { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 1.5, ease: 'power4.out', 
        onComplete: () => {
          setTimeout(() => {
            gsap.to(containerRef.current, { opacity: 0, duration: 1, onComplete: () => setPhase('DONE') })
          }, 1500)
        }
      }
    )
  }

  // Don't render anything if we're done (AppLoader equivalent)
  if (phase === 'DONE') return null

  return (
    <div 
      ref={containerRef}
      style={{
        position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
        background: '#030305', zIndex: 999999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden'
      }}
    >
      {/* Hidden Webcam Feed */}
      <video ref={videoRef} style={{ display: 'none' }} autoPlay playsInline muted />

      {/* PHASE 1: Branding */}
      <div 
        ref={textRef}
        style={{
          display: phase === 'BRANDING' ? 'flex' : 'none', gap: '8px',
          fontFamily: 'Bebas Neue', fontSize: 'clamp(40px, 8vw, 120px)',
          color: '#FFB347', letterSpacing: '8px'
        }}
      >
        {['R','A','N','K','A','U','R','A'].map((char, i) => (
          <span key={i} className="loader-char" style={{ display: 'inline-block' }}>{char}</span>
        ))}
      </div>

      {/* PHASE 2: Requesting Camera */}
      {phase === 'INIT_CAMERA' && (
        <h2 style={{ fontFamily: 'Sora', color: '#00D4FF', letterSpacing: '4px' }}>
          INITIALIZING OPTICS...
        </h2>
      )}

      {/* PHASE 3 & 4: Particle Interaction */}
      {(phase === 'PARTICLES' || phase === 'SUCCESS') && (
        <div style={{ position: 'absolute', width: '100%', height: '100%' }}>
          <Canvas camera={{ position: [0, 0, 10], fov: 45 }}>
            <ambientLight intensity={0.5} />
            <ParticleSphere expansionRef={expansionRef} onExplode={handleExplode} />
          </Canvas>
          
          {phase === 'PARTICLES' && (
            <div style={{ position: 'absolute', bottom: '50px', width: '100%', textAlign: 'center' }}>
              <p style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>
                SHOW YOUR HANDS TO THE ALGORITHM.<br/>
                <span style={{ color: '#00D4FF' }}>CONTRACT FISTS TO STABILIZE. EXPAND TO IGNITE.</span>
              </p>
            </div>
          )}
        </div>
      )}

      {/* PHASE 5: Success State */}
      {phase === 'SUCCESS' && (
        <h1 className="success-text" style={{ 
          position: 'absolute', fontFamily: 'Bebas Neue', fontSize: '150px', 
          color: '#FFB347', textShadow: '0 0 40px rgba(255,179,71,0.5)', zIndex: 10, margin: 0 
        }}>
          WELCOME WARRIORS!
        </h1>
      )}

    </div>
  )
}
