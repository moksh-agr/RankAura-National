import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import HoverVideoCard from '../components/ui/HoverVideoCard'

export default function SelectPath() {
  const navigate = useNavigate()
  const [hoveredColor, setHoveredColor] = useState(null)
  
  const scrollContainerRef = useRef(null)
  const cardsContainerRef = useRef(null)
  const headerRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Header animation
      gsap.fromTo(headerRef.current, 
        { y: -30, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.2, ease: 'power4.out' }
      )

      // Cards entry stagger
      if (cardsContainerRef.current) {
        const cards = cardsContainerRef.current.children
        gsap.fromTo(cards,
          { y: 60, opacity: 0, scale: 0.95 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 1.2,
            stagger: 0.15,
            ease: 'power4.out',
            delay: 0.2
          }
        )
      }
    })
    return () => ctx.revert()
  }, [])

  return (
    <div ref={scrollContainerRef} style={{ 
      width: '100%', 
      minHeight: '100vh', 
      background: '#030305', 
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '80px 40px 60px 40px',
      boxSizing: 'border-box',
      overflow: 'hidden'
    }}>
      {/* Dynamic Background Radial Aura Glow */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, width: '100%', height: '100%',
        background: hoveredColor 
          ? `radial-gradient(circle at 50% 50%, ${hoveredColor}15 0%, transparent 70%)` 
          : 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.01) 0%, transparent 70%)',
        transition: 'background 0.8s ease',
        zIndex: 1,
        pointerEvents: 'none'
      }} />
      
      {/* Global Noise Overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        backgroundImage: 'url(/noise.png)', opacity: 0.05, mixBlendMode: 'overlay', zIndex: 10, pointerEvents: 'none'
      }} />
      
      {/* Cinematic Vignette Overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        background: 'radial-gradient(circle, transparent 50%, rgba(3,3,5,0.8) 100%)', zIndex: 11, pointerEvents: 'none'
      }} />

      {/* Back Button */}
      <button 
        onClick={() => navigate('/')}
        className="magnetic"
        style={{
          position: 'absolute', top: '40px', left: '40px', zIndex: 100,
          background: 'transparent', color: 'rgba(255,255,255,0.6)',
          border: 'none', fontFamily: 'Sora', fontSize: '14px', letterSpacing: '2px',
          cursor: 'none', pointerEvents: 'auto'
        }}
      >
        ← RETURN TO BASE
      </button>

      {/* Header Section */}
      <div ref={headerRef} style={{ textAlign: 'center', marginBottom: '50px', zIndex: 12 }}>
        <h1 style={{ 
          fontFamily: 'Bebas Neue', 
          fontSize: 'clamp(50px, 6vw, 90px)', 
          color: '#fff', 
          margin: 0, 
          textShadow: '0 0 40px rgba(255,255,255,0.1)', 
          letterSpacing: '4px' 
        }}>
          CHOOSE YOUR <span style={{ color: '#FFB347' }}>DESTINY</span>
        </h1>
        <p style={{ 
          fontFamily: 'Sora', 
          fontSize: '13px', 
          color: 'rgba(255,255,255,0.4)', 
          letterSpacing: '6px', 
          marginTop: '15px', 
          textTransform: 'uppercase' 
        }}>
          Select a portal to descend into the arena
        </p>
      </div>

      {/* Cards Grid */}
      <div ref={cardsContainerRef} style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '30px',
        width: '100%',
        maxWidth: '1400px',
        zIndex: 12,
        padding: '10px',
        boxSizing: 'border-box'
      }}>
        {/* Card 1: LogicLords */}
        <div 
          onClick={() => navigate('/dashboard')} 
          onMouseEnter={() => setHoveredColor('#FFB347')}
          onMouseLeave={() => setHoveredColor(null)}
          style={{ cursor: 'none' }}
        >
          <HoverVideoCard 
            title="LOGICLORDS"
            subtitle="THE STANDARD PORTAL"
            videoSrc="/section1.mp4"
            color="#FFB347"
          />
        </div>

        {/* Card 2: Warriors */}
        <div 
          onClick={() => navigate('/warriors')} 
          onMouseEnter={() => setHoveredColor('#00D4FF')}
          onMouseLeave={() => setHoveredColor(null)}
          style={{ cursor: 'none' }}
        >
          <HoverVideoCard 
            title="WARRIORS"
            subtitle="THE HERO MODE"
            videoSrc="/section2.mp4"
            color="#00D4FF"
          />
        </div>

        {/* Card 3: Artists */}
        <div 
          onClick={() => navigate('/artists')} 
          onMouseEnter={() => setHoveredColor('#FF47A3')}
          onMouseLeave={() => setHoveredColor(null)}
          style={{ cursor: 'none' }}
        >
          <HoverVideoCard 
            title="ARTISTS"
            subtitle="THE CREATIVE PORTAL"
            videoSrc="/art.mp4"
            color="#FF47A3"
          />
        </div>

        {/* Card 4: Aura Battle */}
        <div 
          onClick={() => navigate('/battle')} 
          onMouseEnter={() => setHoveredColor('#00FF66')}
          onMouseLeave={() => setHoveredColor(null)}
          style={{ cursor: 'none' }}
        >
          <HoverVideoCard 
            title="AURA BATTLE"
            subtitle="1V1 LIVE CODING DUEL"
            videoSrc="/section1.mp4"
            color="#00FF66"
          />
        </div>
      </div>
    </div>
  )
}
