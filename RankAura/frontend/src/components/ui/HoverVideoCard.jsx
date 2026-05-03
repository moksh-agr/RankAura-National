import { useRef, useState, useEffect } from 'react'
import gsap from 'gsap'

export default function HoverVideoCard({ title, subtitle, videoSrc, color }) {
  const videoRef = useRef(null)
  const cursorRef = useRef(null)
  const [isHovered, setIsHovered] = useState(false)

  const handleMouseEnter = () => {
    setIsHovered(true)
    if (videoRef.current) {
      videoRef.current.play().catch(e => console.log("Video play interrupted", e))
    }
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    if (videoRef.current) {
      videoRef.current.pause()
      setTimeout(() => {
        if (videoRef.current) videoRef.current.currentTime = 0
      }, 500)
    }
  }

  // Lusion-style cursor tracking
  const handleMouseMove = (e) => {
    if (cursorRef.current && isHovered) {
      // Use client coordinates for fixed positioning
      gsap.to(cursorRef.current, {
        x: e.clientX,
        y: e.clientY,
        duration: 0.6,
        ease: 'power3.out',
        overwrite: 'auto'
      })
    }
  }

  // Ensure cursor hides smoothly on mount/unmount
  useEffect(() => {
    if (cursorRef.current && !isHovered) {
      gsap.to(cursorRef.current, { opacity: 0, scale: 0.5, duration: 0.3 })
    } else if (cursorRef.current && isHovered) {
      gsap.to(cursorRef.current, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.5)' })
    }
  }, [isHovered])

  return (
    <div 
      className="magnetic"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      style={{
        position: 'relative',
        width: '100%',
        height: '400px',
        borderRadius: '24px',
        overflow: 'hidden',
        cursor: 'none', // Hide standard cursor entirely within card
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.1)',
        transform: isHovered ? 'scale(1.02)' : 'scale(1)',
        transition: 'all 0.5s cubic-bezier(0.25, 1, 0.5, 1)',
        boxShadow: isHovered ? `0 20px 40px rgba(0,0,0,0.5), 0 0 20px ${color}40` : '0 10px 30px rgba(0,0,0,0.5)'
      }}
    >
      {/* Background Video */}
      <video
        ref={videoRef}
        src={videoSrc}
        muted
        loop
        playsInline
        preload="auto"
        crossOrigin="anonymous"
        style={{
          position: 'absolute',
          top: 0, left: 0, width: '100%', height: '100%',
          objectFit: 'cover',
          opacity: isHovered ? 1 : 0, // Full opacity for bright HD look
          filter: isHovered ? 'contrast(1.15) brightness(1.1) saturate(1.2)' : 'none', // Punch up colors and contrast
          transform: isHovered ? 'scale(1)' : 'scale(1.1)',
          transition: 'all 0.6s cubic-bezier(0.25, 1, 0.5, 1)',
          zIndex: 0
        }}
      />

      {/* Dark Overlay Gradient to ensure text readability ONLY at the bottom */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, width: '100%', height: '100%',
        background: isHovered 
          ? 'linear-gradient(to top, rgba(3,3,5,0.95) 0%, rgba(3,3,5,0.4) 30%, rgba(3,3,5,0) 60%)' // Only dark at bottom
          : 'linear-gradient(to top, rgba(3,3,5,0.8) 0%, rgba(3,3,5,0.4) 100%)',
        transition: 'all 0.5s ease',
        zIndex: 1
      }} />

      {/* Content Container */}
      <div style={{
        position: 'absolute',
        bottom: 0, left: 0, width: '100%', padding: '40px',
        zIndex: 2, display: 'flex', flexDirection: 'column', gap: '10px',
        transform: isHovered ? 'translateY(0)' : 'translateY(10px)',
        transition: 'all 0.5s cubic-bezier(0.25, 1, 0.5, 1)'
      }}>
        <div style={{ 
          fontFamily: 'Sora', fontSize: '14px', color, letterSpacing: '4px',
          textTransform: 'uppercase', fontWeight: 600,
          opacity: isHovered ? 1 : 0.7, transition: 'opacity 0.5s ease'
        }}>
          {subtitle}
        </div>
        <h2 style={{ 
          fontFamily: 'Bebas Neue', fontSize: '48px', color: '#ffffff', 
          lineHeight: 1, margin: 0,
          textShadow: isHovered ? '0 0 20px rgba(255,255,255,0.3)' : 'none',
          transition: 'all 0.5s ease'
        }}>
          {title}
        </h2>
      </div>

      {/* Lusion-Style Custom Follower Cursor */}
      {/* We use position: fixed so it breaks out of the overflow: hidden of the card smoothly */}
      <div
        ref={cursorRef}
        style={{
          position: 'fixed', top: 0, left: 0,
          pointerEvents: 'none', zIndex: 100, // Highest priority overlay
          opacity: 0, // Starts hidden, GSAP controls it
          display: 'flex', alignItems: 'center', gap: '16px'
        }}
      >
        {/* Inner wrapper strictly for the center offset so GSAP x/y handles the main position */}
        <div style={{ transform: 'translate(-50%, -50%)', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ 
            color: '#fff', fontFamily: 'Sora', fontSize: '14px', letterSpacing: '3px', fontWeight: 600,
            textShadow: '0 2px 10px rgba(0,0,0,0.5)'
          }}>PLAY</span>
          
          <div style={{
            width: '70px', height: '70px', borderRadius: '50%',
            background: `linear-gradient(135deg, ${color}, ${color}CC)`,
            boxShadow: `0 10px 30px ${color}80, inset 0 2px 4px rgba(255,255,255,0.3)`,
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            border: '2px solid rgba(255,255,255,0.2)'
          }}>
            {/* Play Triangle Icon */}
            <div style={{
              width: 0, height: 0,
              borderTop: '10px solid transparent',
              borderBottom: '10px solid transparent',
              borderLeft: '16px solid #fff',
              marginLeft: '6px', // Optical alignment for the play button
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
            }} />
          </div>

          <span style={{ 
            color: '#fff', fontFamily: 'Sora', fontSize: '14px', letterSpacing: '3px', fontWeight: 600,
            textShadow: '0 2px 10px rgba(0,0,0,0.5)'
          }}>REEL</span>
        </div>
      </div>

    </div>
  )
}
