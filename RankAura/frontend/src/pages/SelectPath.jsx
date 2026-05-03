import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import useScrollSync from '../hooks/useScrollSync'
import HoverVideoCard from '../components/ui/HoverVideoCard'

export default function SelectPath() {
  const navigate = useNavigate()
  useScrollSync()

  useEffect(() => {
    gsap.fromTo('.path-card', 
      { y: 100, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, stagger: 0.2, ease: "power4.out" }
    )
    gsap.fromTo('.path-title',
      { opacity: 0, scale: 0.9 },
      { opacity: 1, scale: 1, duration: 2, ease: "power3.out" }
    )
  }, [])

  return (
    <div style={{ 
      width: '100vw', minHeight: '100vh', background: '#030305', 
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '50px', position: 'relative', overflow: 'hidden'
    }}>
      
      {/* Dynamic Background */}
      <div style={{
        position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: '800px', height: '800px', background: 'radial-gradient(circle, rgba(123,47,190,0.1) 0%, rgba(3,3,5,1) 70%)',
        zIndex: 0, pointerEvents: 'none'
      }} />

      <h1 className="path-title" style={{ fontFamily: 'Bebas Neue', fontSize: '80px', color: '#fff', zIndex: 10, marginBottom: '60px', textAlign: 'center' }}>
        CHOOSE YOUR <span style={{ color: '#00D4FF' }}>DESTINY</span>
      </h1>

      <div style={{ display: 'flex', gap: '30px', zIndex: 10, width: '100%', maxWidth: '1600px', justifyContent: 'center', padding: '0 40px' }}>
        
        {/* LogicLords Path */}
        <div className="path-card" onClick={() => navigate('/dashboard')} style={{ flex: 1, maxWidth: '400px' }}>
          <HoverVideoCard 
            title="FOR THE LOGICLORDS" 
            subtitle="STANDARD PORTAL"
            color="#FFB347"
            videoSrc="/section1.mp4"
          />
        </div>

        {/* Warriors Path */}
        <div className="path-card" onClick={() => navigate('/warriors')} style={{ flex: 1, maxWidth: '400px' }}>
          <HoverVideoCard 
            title="FOR THE WARRIORS" 
            subtitle="HERO MODE"
            color="#00D4FF"
            videoSrc="/section2.mp4"
          />
        </div>

        {/* Artists Path */}
        <div className="path-card" onClick={() => navigate('/artists')} style={{ flex: 1, maxWidth: '400px' }}>
          <HoverVideoCard 
            title="FOR THE ARTISTS" 
            subtitle="CREATIVE PORTAL"
            color="#FF47A3"
            videoSrc="/art.mp4"
          />
        </div>

      </div>

      <button 
        onClick={() => navigate('/')}
        className="magnetic"
        style={{
          marginTop: '60px', zIndex: 10,
          background: 'transparent', color: 'rgba(255,255,255,0.4)',
          border: 'none', fontFamily: 'Sora', fontSize: '14px', letterSpacing: '2px',
          cursor: 'none'
        }}
      >
        ← RETURN TO BASE
      </button>

    </div>
  )
}
