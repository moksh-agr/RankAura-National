import { useEffect, useRef } from 'react'
import gsap from 'gsap'

export default function Cursor() {
  const canvasRef = useRef(null)
  const pointerRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
  const trailRef = useRef([])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animationFrameId
    
    // Resize canvas
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Params for the fluid line
    const params = {
      pointsNumber: 40,
      widthFactor: 0.3,
      mouseThreshold: 0.6,
      spring: 0.4,
      friction: 0.5
    }

    // Initialize trail points
    for (let i = 0; i < params.pointsNumber; i++) {
      trailRef.current.push({
        x: pointerRef.current.x,
        y: pointerRef.current.y,
        vx: 0,
        vy: 0
      })
    }

    const onMouseMove = (e) => {
      pointerRef.current.x = e.clientX
      pointerRef.current.y = e.clientY
    }
    window.addEventListener('mousemove', onMouseMove)

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Update head point
      trailRef.current[0].x = pointerRef.current.x
      trailRef.current[0].y = pointerRef.current.y

      // Calculate spring physics for trailing points
      for (let i = 1; i < params.pointsNumber; i++) {
        const prev = trailRef.current[i - 1]
        const current = trailRef.current[i]

        current.vx += (prev.x - current.x) * params.spring
        current.vy += (prev.y - current.y) * params.spring
        current.vx *= params.friction
        current.vy *= params.friction

        current.x += current.vx
        current.y += current.vy
      }

      // Draw the fluid line
      ctx.beginPath()
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      for (let i = 0; i < params.pointsNumber - 1; i++) {
        const p = trailRef.current[i]
        const nextP = trailRef.current[i + 1]
        
        // Dynamic thickness based on position in trail
        ctx.lineWidth = (params.pointsNumber - i) * params.widthFactor
        
        // Gradient color for RankAura gold -> violet -> fade
        const gradient = ctx.createLinearGradient(p.x, p.y, nextP.x, nextP.y)
        const alpha = 1 - (i / params.pointsNumber)
        gradient.addColorStop(0, `rgba(255, 179, 71, ${alpha})`) // Gold
        gradient.addColorStop(1, `rgba(123, 47, 190, ${alpha * 0.5})`) // Violet
        
        ctx.strokeStyle = gradient
        
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        // Smooth curve
        const xc = (p.x + nextP.x) / 2
        const yc = (p.y + nextP.y) / 2
        ctx.quadraticCurveTo(p.x, p.y, xc, yc)
        ctx.stroke()
      }

      // Draw glowing head
      ctx.beginPath()
      ctx.arc(pointerRef.current.x, pointerRef.current.y, 4, 0, Math.PI * 2)
      ctx.fillStyle = '#FFFFFF'
      ctx.shadowBlur = 15
      ctx.shadowColor = '#FFB347'
      ctx.fill()
      ctx.shadowBlur = 0 // reset

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouseMove)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        mixBlendMode: 'screen'
      }}
    />
  )
}
