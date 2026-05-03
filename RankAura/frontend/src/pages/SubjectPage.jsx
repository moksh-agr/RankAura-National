import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Canvas, useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import useScrollSync from '../hooks/useScrollSync'
import SplitText from '../components/ui/SplitText'
import { DOMAIN_PROBLEMS } from '../data/curriculum'
import useProgressStore from '../store/progressStore'

gsap.registerPlugin(ScrollTrigger)

const SUBJECT_DATA = {
  dsa: { 
    title: 'DATA STRUCTURES', subtitle: '& ALGORITHMS', color: '#00D4FF', 
  },
  'ai-ml': { 
    title: 'ARTIFICIAL', subtitle: 'INTELLIGENCE', color: '#7B2FBE', 
  },
  'system-design': { 
    title: 'SYSTEM', subtitle: 'DESIGN', color: '#FF6B6B', 
  },
  'frontend': {
    title: 'FRONTEND', subtitle: 'ENGINEERING', color: '#FFB347',
  },
  'backend': {
    title: 'BACKEND', subtitle: 'ENGINEERING', color: '#FF6B6B',
  }
}

// 3D Model specific to the learning platform
function SubjectModel({ color, type }) {
  const meshRef = useRef()
  useFrame(({ clock, pointer }) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = clock.getElapsedTime() * 0.2 + (pointer.y * 0.5)
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.3 + (pointer.x * 0.5)
    }
  })

  const getGeometry = () => {
    switch(type) {
      case 'dsa': return <icosahedronGeometry args={[2.5, 1]} />
      case 'ai-ml': return <sphereGeometry args={[2.5, 16, 16]} />
      case 'system-design': return <boxGeometry args={[3, 3, 3]} />
      case 'backend': return <cylinderGeometry args={[2, 2, 4, 16]} />
      case 'frontend': 
      default: return <torusKnotGeometry args={[2, 0.4, 256, 32]} />
    }
  }

  return (
    <mesh ref={meshRef}>
      {getGeometry()}
      <meshStandardMaterial 
        color={color} 
        emissive={color} 
        emissiveIntensity={1.5} 
        wireframe={true} 
      />
    </mesh>
  )
}

function LiveActivityFeed({ color, subjectId }) {
  const [feed, setFeed] = useState([])
  const feedRef = useRef(null)

  useEffect(() => {
    // Random generator for mock live feed
    const interval = setInterval(() => {
      const actions = ['SOLVED', 'ATTEMPTING', 'FAILED', 'REACHED RANK']
      const action = actions[Math.floor(Math.random() * actions.length)]
      
      const userId = `User_${Math.random().toString(36).substring(7).toUpperCase()}`
      const qNum = Math.floor(Math.random() * 60) + 1
      let message = ''
      
      if (action === 'REACHED RANK') {
        message = `reached Global Rank ${Math.floor(Math.random() * 1000) + 1}!`
      } else {
        message = `${action.toLowerCase()} Advanced Challenge ${qNum}`
      }

      const newActivity = {
        id: Date.now(),
        user: userId,
        action,
        message,
        time: 'Just now'
      }

      setFeed(prev => [newActivity, ...prev].slice(0, 4)) // Keep last 4
    }, 3000)

    return () => clearInterval(interval)
  }, [subjectId])

  useEffect(() => {
    if (feedRef.current && feed.length > 0) {
      const firstChild = feedRef.current.children[0]
      if (firstChild) {
        gsap.fromTo(firstChild, 
          { opacity: 0, x: -20 }, 
          { opacity: 1, x: 0, duration: 0.5, ease: 'power2.out' }
        )
      }
    }
  }, [feed])

  return (
    <div style={{ position: 'absolute', bottom: '25%', left: '50px', width: '320px', pointerEvents: 'none' }}>
      <h4 style={{ fontFamily: 'Sora', fontSize: '10px', letterSpacing: '2px', color: color, margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ width: '6px', height: '6px', background: color, borderRadius: '50%', display: 'inline-block', boxShadow: `0 0 10px ${color}` }}></span>
        LIVE ACTIVITY FEED
      </h4>
      <div ref={feedRef} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {feed.map((item) => (
          <div key={item.id} style={{ 
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
            padding: '12px', borderRadius: '8px', backdropFilter: 'blur(5px)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontFamily: 'Sora', fontSize: '12px', fontWeight: 600, color: '#fff' }}>{item.user}</span>
              <span style={{ fontFamily: 'Sora', fontSize: '10px', color: 'rgba(255,255,255,0.4)' }}>{item.time}</span>
            </div>
            <p style={{ fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.6)', margin: 0 }}>
              <span style={{ 
                color: item.action === 'SOLVED' || item.action === 'REACHED RANK' ? '#00FF66' : 
                       item.action === 'FAILED' ? '#FF6B6B' : color
              }}>
                {item.message}
              </span>
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SubjectPage() {
  const { subjectId } = useParams()
  const navigate = useNavigate()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [subjectId])

  const data = SUBJECT_DATA[subjectId] || SUBJECT_DATA.dsa
  const problems = DOMAIN_PROBLEMS[subjectId] || []
  
  const domainProgress = useProgressStore(state => state.progress[subjectId] || { rank: 'Unranked', points: 0, solved: [] })
  
  const topicsRef = useRef(null)
  useScrollSync()

  useEffect(() => {
    if (topicsRef.current) {
      const items = topicsRef.current.querySelectorAll('.topic-card')
      
      // Cleanup previous ScrollTriggers to prevent memory leaks during hot reloads
      ScrollTrigger.getAll().forEach(t => t.kill())

      items.forEach((item) => {
        gsap.fromTo(item,
          { opacity: 0, y: 100, scale: 0.95 },
          { 
            opacity: 1, y: 0, scale: 1, 
            duration: 0.8, ease: 'expo.out',
            scrollTrigger: {
              trigger: item,
              start: "top 95%",
              toggleActions: "play none none reverse"
            }
          }
        )
      })
    }
  }, [subjectId, problems])

  const toggleBookmark = useProgressStore(state => state.toggleBookmark)

  return (
    <div style={{ minHeight: '100vh', background: '#030305', color: '#fff', display: 'flex', flexDirection: 'column' }}>
      
      {/* Navbar Overlay */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, width: '100%', 
        padding: '30px 50px', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', zIndex: 100, pointerEvents: 'none'
      }}>
        <span 
          className="magnetic"
          onClick={() => navigate('/dashboard')}
          style={{ pointerEvents: 'auto', fontFamily: 'Bebas Neue', fontSize: '24px', color: '#fff', letterSpacing: '4px', cursor: 'none' }}>
          ← RETURN TO DASHBOARD
        </span>
      </nav>

      {/* Top Header: 3D Visualization & Live Feed (Full Width) */}
      <div style={{ position: 'relative', width: '100%', height: '80vh', borderBottom: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
        <Canvas camera={{ position: [0, 0, 8] }}>
          <ambientLight intensity={0.5} />
          <SubjectModel color={data.color} type={subjectId} />
          <EffectComposer>
            <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} intensity={2} />
          </EffectComposer>
        </Canvas>
        
        {/* Floating Futuristic UI Overlays */}
        <div style={{ position: 'absolute', top: '120px', left: '50px', display: 'flex', gap: '30px' }}>
          <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', background: 'rgba(255,255,255,0.02)', border: `1px solid ${data.color}40` }}>
            <p style={{ fontFamily: 'Sora', fontSize: '10px', letterSpacing: '2px', color: 'rgba(255,255,255,0.5)', margin: '0 0 8px 0' }}>DOMAIN RANK</p>
            <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: data.color, margin: 0, lineHeight: 1 }}>{domainProgress.rank}</h2>
          </div>
          <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', background: 'rgba(255,255,255,0.02)', border: `1px solid ${data.color}40` }}>
            <p style={{ fontFamily: 'Sora', fontSize: '10px', letterSpacing: '2px', color: 'rgba(255,255,255,0.5)', margin: '0 0 8px 0' }}>AURA GENERATED</p>
            <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: '#fff', margin: 0, lineHeight: 1 }}>{domainProgress.points}</h2>
          </div>
        </div>

        <div style={{ position: 'absolute', top: '120px', right: '50px', textAlign: 'right' }}>
           <p style={{ fontFamily: 'Sora', fontSize: '10px', letterSpacing: '2px', color: '#00FF66', margin: '0 0 8px 0', textShadow: '0 0 10px rgba(0,255,102,0.5)' }}>● SERVER ONLINE</p>
           <p style={{ fontFamily: 'Sora', fontSize: '10px', letterSpacing: '2px', color: 'rgba(255,255,255,0.4)', margin: 0 }}>LIVE COMPETITORS: 12,402</p>
        </div>

        {/* Live Activity Feed */}
        <LiveActivityFeed color={data.color} subjectId={subjectId} />

        {/* Absolute Title Overlay */}
        <div style={{ position: 'absolute', bottom: '10%', right: '50px', pointerEvents: 'none', textAlign: 'right' }}>
          <SplitText text={[data.title, data.subtitle]} className="subject-header" />
          <style>{`
            .subject-header .split-line-inner {
              font-family: 'Bebas Neue';
              font-size: clamp(60px, 8vw, 120px);
              line-height: 0.85;
              color: #fff;
            }
            .subject-header .split-line:first-child .split-line-inner {
              color: transparent;
              -webkit-text-stroke: 2px ${data.color};
            }
          `}</style>
        </div>
      </div>

      {/* Bottom Column: Full Width Scrollable Timeline */}
      <div style={{ width: '100%', padding: '100px 50px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: '1200px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '60px' }}>
            <h3 style={{ fontFamily: 'Sora', fontSize: '16px', letterSpacing: '4px', color: 'rgba(255,255,255,0.4)', margin: 0 }}>
              PROBLEM ARENA TIMELINE
            </h3>
            <span style={{ fontFamily: 'Sora', fontSize: '13px', color: data.color, fontWeight: 700, padding: '8px 16px', background: `${data.color}20`, borderRadius: '20px' }}>
              {problems.length} MISSIONS AVAILABLE
            </span>
          </div>

          {problems.length === 0 ? (
            <p style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.5)' }}>More problems coming soon to this domain.</p>
          ) : (
            <div ref={topicsRef} style={{ display: 'flex', flexDirection: 'column', gap: '30px', position: 'relative' }}>
              {/* Vertical connection line */}
              <div style={{ position: 'absolute', left: '40px', top: '0', bottom: '0', width: '2px', background: 'rgba(255,255,255,0.05)', zIndex: 0 }} />

              {problems.map((problem, i) => {
                const isSolved = domainProgress.solved.includes(problem.id)
                const isBookmarked = (domainProgress.bookmarked || []).includes(problem.id)
                
                // Deterministic mock attempt count based on problem ID so it doesn't flicker
                const attempts = Math.floor(Math.abs(Math.sin(i * 123.45)) * 40000) + 1000

                return (
                  <div 
                    key={problem.id} 
                    className="topic-card glass-panel"
                    style={{
                      position: 'relative', zIndex: 1,
                      padding: '30px 40px', borderRadius: '24px',
                      background: isSolved ? `linear-gradient(135deg, rgba(255,255,255,0.02) 0%, ${data.color}10 100%)` : 'rgba(255,255,255,0.02)',
                      border: isSolved ? `1px solid ${data.color}50` : '1px solid rgba(255,255,255,0.05)',
                      display: 'flex', alignItems: 'center', gap: '40px',
                      transition: 'all 0.3s'
                    }}
                  >
                    <div style={{ 
                      width: '80px', height: '80px', borderRadius: '50%', 
                      background: isSolved ? data.color : '#030305', border: `2px solid ${data.color}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'Bebas Neue', fontSize: '32px', color: isSolved ? '#030305' : data.color,
                      boxShadow: `0 0 20px ${data.color}40`, flexShrink: 0
                    }}>
                      {isSolved ? '✓' : `0${i + 1}`}
                    </div>
                    
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <h4 style={{ fontFamily: 'Sora', fontSize: '28px', fontWeight: 700, margin: 0, color: isSolved ? '#fff' : 'rgba(255,255,255,0.9)' }}>
                          {problem.title}
                        </h4>
                        
                        {/* Bookmark Icon */}
                        <div 
                          className="magnetic"
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleBookmark(subjectId, problem.id)
                          }}
                          style={{ 
                            cursor: 'none', padding: '10px', borderRadius: '50%', 
                            background: isBookmarked ? `${data.color}20` : 'rgba(255,255,255,0.05)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            transition: 'all 0.2s'
                          }}
                        >
                          {isBookmarked ? (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill={data.color} stroke={data.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                            </svg>
                          ) : (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                            </svg>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                        <span style={{ fontFamily: 'Sora', fontSize: '14px', fontWeight: 600, color: problem.difficulty === 'Easy' ? '#00D4FF' : problem.difficulty === 'Medium' ? '#FFB347' : '#FF6B6B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: problem.difficulty === 'Easy' ? '#00D4FF' : problem.difficulty === 'Medium' ? '#FFB347' : '#FF6B6B' }}></span>
                          {problem.difficulty}
                        </span>
                        <span style={{ fontFamily: 'Sora', fontSize: '14px', color: 'rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                          +{problem.points} Aura Points
                        </span>
                        <span style={{ fontFamily: 'Sora', fontSize: '14px', color: 'rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                          {attempts.toLocaleString()} Attempted
                        </span>
                      </div>
                    </div>
                    
                    {/* Enter Arena Button */}
                    <button 
                      onClick={() => navigate(`/arena/${subjectId}/${problem.id}`)}
                      className="magnetic"
                      style={{
                        padding: '16px 32px', borderRadius: '50px',
                        background: 'transparent', border: `1px solid ${data.color}`,
                        color: data.color, fontFamily: 'Sora', fontSize: '14px', fontWeight: 700,
                        cursor: 'none', transition: 'all 0.3s'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = data.color
                        e.currentTarget.style.color = '#030305'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'transparent'
                        e.currentTarget.style.color = data.color
                      }}
                    >
                      {isSolved ? 'REVIEW CODE' : 'SOLVE MISSION'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
