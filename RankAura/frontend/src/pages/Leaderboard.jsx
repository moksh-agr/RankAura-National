import { useState, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import useProgressStore from '../store/progressStore'

export default function Leaderboard() {
  const navigate = useNavigate()
  const [isRevealed, setIsRevealed] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState(null)
  
  const containerRef = useRef(null)
  const titleRef = useRef(null)
  const gridRef = useRef(null)
  const listRef = useRef(null)

  const progress = useProgressStore(state => state.progress)
  const totalAura = Object.values(progress).reduce((acc, curr) => acc + curr.points, 0)

  // Use the user's totalAura to figure out their mock global rank dynamically
  const calculatedGlobalRank = Math.max(1, 8450 - totalAura)

  const ranks = [
    { id: 'college', title: 'COLLEGE RANK', rank: Math.max(1, 4 - Math.floor(totalAura/50)), label: 'SRM UNIVERSITY', color: '#00D4FF' },
    { id: 'city', title: 'CITY RANK', rank: Math.max(1, 12 - Math.floor(totalAura/20)), label: 'RAIPUR', color: '#FFB347' },
    { id: 'state', title: 'STATE RANK', rank: Math.max(1, 142 - Math.floor(totalAura/10)), label: 'CHHATTISGARH', color: '#FF6B6B' },
    { id: 'global', title: 'GLOBAL RANK', rank: calculatedGlobalRank, label: 'WORLDWIDE', color: '#7B2FBE' }
  ]

  // Generate 100 mock users for the selected category
  const mockList = useMemo(() => {
    if (!selectedCategory) return []
    const currentRankObj = ranks.find(r => r.id === selectedCategory)
    
    // We want the user to be in the list, surrounded by mock players with slightly more/less points.
    const list = Array.from({ length: 100 }).map((_, i) => ({
      rank: Math.max(1, currentRankObj.rank - 50 + i),
      name: `User_${Math.random().toString(36).substring(7).toUpperCase()}`,
      points: totalAura + (50 - i) * 10,
      isCurrentUser: false
    }))
    
    // Inject the real user at exactly the middle of this rendered view (index 50)
    list[50] = { 
      rank: currentRankObj.rank, 
      name: 'MOKSH AGRAWAL', 
      points: totalAura, 
      isCurrentUser: true 
    }
    
    return list.sort((a, b) => b.points - a.points)
  }, [selectedCategory, totalAura])

  const handleReveal = () => {
    if (isRevealed) return
    setIsRevealed(true)

    const tl = gsap.timeline()
    
    // 1. Title shatters/fades out violently
    tl.to(titleRef.current, {
      scale: 4,
      opacity: 0,
      filter: 'blur(30px)',
      duration: 0.6,
      ease: 'power4.in'
    })

    // 2. Hide title to allow clicks to pass through
    tl.set(titleRef.current, { display: 'none' })

    // 3. Perfect Symmetric Center Spread
    const cards = gridRef.current.querySelectorAll('.rank-card')
    tl.fromTo(cards, 
      { 
        opacity: 0, 
        scale: 0.2, 
        x: (index) => (index % 2 === 0 ? 300 : -300), // Pull towards center
        y: (index) => (index < 2 ? 300 : -300),       // Pull towards center
      },
      { 
        opacity: 1, 
        scale: 1, 
        x: 0, 
        y: 0, 
        stagger: 0.1,
        duration: 1.2,
        ease: 'expo.out' 
      }
    )
  }

  const selectCategory = (categoryId) => {
    // Fade out grid, show list
    gsap.to(gridRef.current, {
      opacity: 0, scale: 0.9, duration: 0.4, ease: 'power2.in',
      onComplete: () => {
        gridRef.current.style.display = 'none'
        setSelectedCategory(categoryId)
      }
    })
  }

  const backToGrid = () => {
    // Fade out list, show grid
    gsap.to(listRef.current, {
      opacity: 0, y: 50, duration: 0.4, ease: 'power2.in',
      onComplete: () => {
        setSelectedCategory(null)
        gridRef.current.style.display = 'grid'
        gsap.fromTo(gridRef.current, 
          { opacity: 0, scale: 0.9 }, 
          { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' }
        )
      }
    })
  }

  useEffect(() => {
    if (!isRevealed && titleRef.current) {
      gsap.to(titleRef.current, {
        y: -20,
        duration: 2,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut'
      })
    }
  }, [isRevealed])

  // Animate the list appearing
  useEffect(() => {
    if (selectedCategory && listRef.current) {
      const rows = listRef.current.querySelectorAll('.list-row')
      gsap.fromTo(rows,
        { opacity: 0, x: -50 },
        { opacity: 1, x: 0, stagger: 0.02, duration: 0.6, ease: 'power3.out' }
      )
    }
  }, [selectedCategory])

  return (
    <div 
      ref={containerRef}
      style={{ 
        minHeight: '100vh', 
        background: '#030305', 
        color: '#fff', 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: selectedCategory ? 'flex-start' : 'center',
        paddingTop: selectedCategory ? '150px' : '0',
        paddingBottom: '100px',
        position: 'relative',
        overflowX: 'hidden'
      }}
    >
      {!selectedCategory && (
        <>
          {/* Intro Title that user clicks to shatter */}
          <div 
            ref={titleRef}
            onClick={handleReveal}
            className="magnetic"
            style={{
              position: 'absolute',
              top: '50%', left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              cursor: 'none',
              zIndex: 10
            }}
          >
            <h1 style={{ 
              fontFamily: 'Bebas Neue', 
              fontSize: 'clamp(80px, 15vw, 250px)', 
              margin: 0, 
              lineHeight: 0.8,
              background: 'linear-gradient(to bottom, #fff, rgba(255,255,255,0.2))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 40px rgba(255,255,255,0.2))'
            }}>
              HALL OF<br/>FAME
            </h1>
            <p style={{ fontFamily: 'Sora', fontSize: '18px', color: '#FFB347', letterSpacing: '8px', marginTop: '40px', opacity: 0.8 }}>
              CLICK TO REVEAL YOUR GLORY
            </p>
          </div>

          {/* The 4 Ranks Grid */}
          <div 
            ref={gridRef}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '40px',
              width: '100%',
              maxWidth: '1000px', // Constrain to make symmetric spread visible
              padding: '0 50px',
              pointerEvents: isRevealed ? 'auto' : 'none',
              position: 'relative',
              zIndex: 5
            }}
          >
            {ranks.map((r, i) => (
              <div 
                key={i}
                onClick={() => selectCategory(r.id)}
                className="rank-card glass-panel magnetic group"
                style={{
                  opacity: 0, 
                  padding: '60px 40px',
                  borderRadius: '32px',
                  border: `1px solid ${r.color}40`,
                  background: `linear-gradient(135deg, rgba(255,255,255,0.02) 0%, ${r.color}10 100%)`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  boxShadow: `0 20px 50px ${r.color}20`,
                  transition: 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1), box-shadow 0.5s',
                  cursor: 'none',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-10px) scale(1.02)'
                  e.currentTarget.style.boxShadow = `0 30px 60px ${r.color}40`
                  const img = e.currentTarget.querySelector('.rank-bg-img')
                  if (img) {
                    img.style.opacity = '0.6'
                    img.style.transform = 'scale(1)'
                  }
                  const content = e.currentTarget.querySelector('.rank-content')
                  if (content) {
                    content.style.transform = 'scale(1.05)'
                  }
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0px) scale(1)'
                  e.currentTarget.style.boxShadow = `0 20px 50px ${r.color}20`
                  const img = e.currentTarget.querySelector('.rank-bg-img')
                  if (img) {
                    img.style.opacity = '0'
                    img.style.transform = 'scale(1.1)'
                  }
                  const content = e.currentTarget.querySelector('.rank-content')
                  if (content) {
                    content.style.transform = 'scale(1)'
                  }
                }}
              >
                {/* Cinematic Background Image Reveal */}
                <img 
                  className="rank-bg-img"
                  src={`/${r.id}.jpeg`} 
                  alt={r.title}
                  style={{
                    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                    objectFit: 'cover', opacity: 0, transform: 'scale(1.1)',
                    transition: 'all 0.6s cubic-bezier(0.25, 1, 0.5, 1)',
                    zIndex: 0, pointerEvents: 'none',
                    filter: 'brightness(0.7) contrast(1.1)'
                  }} 
                />

                <div className="rank-content" style={{ zIndex: 1, position: 'relative', transition: 'all 0.5s ease', width: '100%' }}>
                  <h3 style={{ fontFamily: 'Sora', fontSize: '14px', letterSpacing: '4px', color: 'rgba(255,255,255,0.7)', margin: '0 0 20px 0', textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>
                    {r.title}
                  </h3>
                  <div style={{ 
                    fontFamily: 'Bebas Neue', 
                    fontSize: '120px', 
                    color: r.color, 
                    lineHeight: 1, 
                    marginBottom: '10px',
                    textShadow: `0 0 40px ${r.color}80, 0 4px 10px rgba(0,0,0,0.8)`
                  }}>
                    #{r.rank}
                  </div>
                  <div style={{ fontFamily: 'Sora', fontSize: '20px', fontWeight: 600, color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>
                    {r.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* The 100-Person List View */}
      {selectedCategory && (
        <div ref={listRef} style={{ width: '100%', maxWidth: '800px', padding: '0 50px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '64px', margin: 0, color: ranks.find(r => r.id === selectedCategory).color }}>
              {ranks.find(r => r.id === selectedCategory).title} LEADERBOARD
            </h2>
            <button 
              onClick={backToGrid}
              className="magnetic"
              style={{
                background: 'transparent', border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff', padding: '12px 24px', borderRadius: '50px',
                fontFamily: 'Bebas Neue', fontSize: '20px', letterSpacing: '2px', cursor: 'none'
              }}
            >
              ← CATEGORIES
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {mockList.map((user, idx) => (
              <div 
                key={idx}
                className="list-row glass-panel"
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '20px 40px', borderRadius: '16px',
                  background: user.isCurrentUser ? 'rgba(255,179,71,0.1)' : 'rgba(255,255,255,0.02)',
                  borderLeft: user.isCurrentUser ? '4px solid #FFB347' : '1px solid rgba(255,255,255,0.05)',
                  boxShadow: user.isCurrentUser ? '0 0 30px rgba(255,179,71,0.2)' : 'none'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '30px' }}>
                  <span style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: user.isCurrentUser ? '#FFB347' : 'rgba(255,255,255,0.3)', width: '60px' }}>
                    #{user.rank}
                  </span>
                  <span style={{ fontFamily: 'Sora', fontSize: '16px', fontWeight: user.isCurrentUser ? 800 : 500, color: user.isCurrentUser ? '#FFB347' : '#fff' }}>
                    {user.name}
                  </span>
                </div>
                <div style={{ fontFamily: 'Bebas Neue', fontSize: '24px', color: '#00D4FF' }}>
                  {user.points.toLocaleString()} PTS
                </div>
              </div>
            ))}
          </div>
          
        </div>
      )}

    </div>
  )
}
