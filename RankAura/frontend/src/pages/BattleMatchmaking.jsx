import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import useUserStore from '../store/userStore'
import useProgressStore from '../store/progressStore'

export default function BattleMatchmaking() {
  const navigate = useNavigate()
  const { user } = useUserStore()
  const progress = useProgressStore(state => state.progress)
  
  // Calculate total aura for display
  const totalAura = Object.values(progress).reduce((acc, curr) => acc + (curr.points || 0), 0)
  // Mock Campus Rank based on Aura
  const campusRank = Math.max(1, 150 - Math.floor(totalAura / 10))

  const [isSearching, setIsSearching] = useState(false)
  const [matchFound, setMatchFound] = useState(false)
  
  const radarRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    // Initial fade in
    gsap.fromTo(containerRef.current, 
      { opacity: 0, y: 50 },
      { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }
    )
  }, [])

  const handleRandomQueue = () => {
    setIsSearching(true)
    
    // Animate radar scanning
    gsap.to(radarRef.current, {
      rotation: 360,
      duration: 2,
      repeat: -1,
      ease: 'linear'
    })

    // Simulate finding a match after 3 seconds
    setTimeout(() => {
      setIsSearching(false)
      setMatchFound(true)
      
      // Match found cinematic effect
      gsap.to(containerRef.current, {
        scale: 1.05,
        opacity: 0,
        duration: 1.5,
        delay: 1,
        ease: 'power3.in',
        onComplete: () => {
          navigate('/battle/arena')
        }
      })
    }, 3000)
  }

  return (
    <div style={{
      width: '100vw', minHeight: '100vh', background: '#030305',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden', color: '#fff'
    }}>
      
      {/* Background Grid & Glow */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        background: 'linear-gradient(rgba(0, 255, 102, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 102, 0.05) 1px, transparent 1px)',
        backgroundSize: '50px 50px', zIndex: 0, opacity: 0.3
      }} />
      <div style={{
        position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(0,255,102,0.1) 0%, rgba(3,3,5,0) 70%)',
        zIndex: 0, pointerEvents: 'none'
      }} />

      {/* Top Nav Minimal */}
      <div style={{ position: 'absolute', top: '40px', left: '40px', zIndex: 10 }}>
        <button 
          onClick={() => navigate('/select-path')}
          style={{
            background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)',
            fontFamily: 'Sora', fontSize: '14px', letterSpacing: '2px', cursor: 'none'
          }}>
          ← ABORT MISSION
        </button>
      </div>

      <div ref={containerRef} style={{ zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: '800px' }}>
        
        <h1 style={{ fontFamily: 'Bebas Neue', fontSize: '100px', color: '#00FF66', margin: '0 0 10px 0', textShadow: '0 0 20px rgba(0,255,102,0.4)' }}>
          AURA BATTLE
        </h1>
        <p style={{ fontFamily: 'Sora', fontSize: '18px', color: 'rgba(255,255,255,0.7)', letterSpacing: '4px', marginBottom: '60px' }}>
          1V1 LIVE CODING DUEL
        </p>

        {/* User Stats Banner */}
        <div style={{ 
          background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,255,102,0.2)',
          padding: '20px 40px', borderRadius: '16px', display: 'flex', gap: '60px', marginBottom: '60px',
          backdropFilter: 'blur(10px)'
        }}>
          <div>
            <div style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>CHALLENGER</div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: '#fff' }}>{user?.displayName?.toUpperCase() || 'PLAYER ONE'}</div>
          </div>
          <div>
            <div style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>CAMPUS RANK</div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: '#FFB347' }}>#{campusRank}</div>
          </div>
          <div>
            <div style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px' }}>AURA POINTS</div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: '#00D4FF' }}>{totalAura}</div>
          </div>
        </div>

        {/* Matchmaking Actions */}
        {!isSearching && !matchFound && (
          <div style={{ display: 'flex', gap: '30px' }}>
            <button 
              className="magnetic"
              onClick={handleRandomQueue}
              style={{
                background: 'rgba(0,255,102,0.1)', border: '2px solid #00FF66',
                color: '#00FF66', padding: '24px 60px', borderRadius: '50px',
                fontFamily: 'Bebas Neue', fontSize: '32px', letterSpacing: '2px',
                cursor: 'none', transition: 'all 0.3s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#00FF66'; e.currentTarget.style.color = '#030305' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,255,102,0.1)'; e.currentTarget.style.color = '#00FF66' }}
            >
              RANDOM QUEUE
            </button>
            <button 
              className="magnetic"
              style={{
                background: 'transparent', border: '2px solid rgba(255,255,255,0.2)',
                color: '#fff', padding: '24px 60px', borderRadius: '50px',
                fontFamily: 'Bebas Neue', fontSize: '32px', letterSpacing: '2px',
                cursor: 'none', transition: 'all 0.3s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
            >
              DIRECT CHALLENGE
            </button>
          </div>
        )}

        {/* Searching UI */}
        {isSearching && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '200px', height: '200px', marginBottom: '30px' }}>
              {/* Radar Circles */}
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', borderRadius: '50%', border: '1px solid rgba(0,255,102,0.2)' }} />
              <div style={{ position: 'absolute', top: '25%', left: '25%', width: '50%', height: '50%', borderRadius: '50%', border: '1px solid rgba(0,255,102,0.4)' }} />
              <div style={{ position: 'absolute', top: '48%', left: '48%', width: '4%', height: '4%', background: '#00FF66', borderRadius: '50%', boxShadow: '0 0 10px #00FF66' }} />
              {/* Radar Scanner Line */}
              <div 
                ref={radarRef}
                style={{ 
                  position: 'absolute', top: '50%', left: '50%', width: '50%', height: '2px', 
                  background: 'linear-gradient(90deg, transparent, #00FF66)', transformOrigin: '0% 50%' 
                }} 
              />
            </div>
            <h3 style={{ fontFamily: 'Bebas Neue', fontSize: '36px', color: '#fff', letterSpacing: '2px', animation: 'pulse 1.5s infinite' }}>
              SEARCHING ALGORITHM...
            </h3>
            <p style={{ fontFamily: 'Sora', fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>FINDING SUITABLE OPPONENT IN YOUR BRACKET</p>
          </div>
        )}

        {/* Match Found UI */}
        {matchFound && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '60px', color: '#00FF66', letterSpacing: '4px', textShadow: '0 0 20px rgba(0,255,102,0.5)' }}>
              OPPONENT FOUND!
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '40px', marginTop: '40px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>YOU</div>
                <div style={{ fontFamily: 'Bebas Neue', fontSize: '40px', color: '#fff' }}>{user?.displayName || 'CHAMPION'}</div>
                <div style={{ fontFamily: 'Sora', fontSize: '14px', color: '#FFB347' }}>Rank #{campusRank}</div>
              </div>
              <div style={{ fontFamily: 'Bebas Neue', fontSize: '40px', color: '#FF6B6B' }}>VS</div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>OPPONENT</div>
                <div style={{ fontFamily: 'Bebas Neue', fontSize: '40px', color: '#fff' }}>ANONYMOUS_FOX</div>
                <div style={{ fontFamily: 'Sora', fontSize: '14px', color: '#00D4FF' }}>Rank #{campusRank - 2 > 0 ? campusRank - 2 : 1}</div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
