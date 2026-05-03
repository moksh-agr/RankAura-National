import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import useScrollSync from '../hooks/useScrollSync'
import SplitText from '../components/ui/SplitText'
import HoverCard from '../components/ui/HoverCard'
import useUserStore from '../store/userStore'
import useProgressStore from '../store/progressStore'
import DashboardScene from '../components/webgl/DashboardScene'

gsap.registerPlugin(ScrollTrigger)

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useUserStore()
  
  const progress = useProgressStore(state => state.progress)
  const totalAura = Object.values(progress).reduce((acc, curr) => acc + curr.points, 0)

  useScrollSync()

  const statsRef = useRef([])
  const cardsContainerRef = useRef()

  useEffect(() => {
    // Animate stats counters
    statsRef.current.forEach((el, i) => {
      if (!el) return;
      const target = parseInt(el.getAttribute('data-target'), 10)
      gsap.to(el, {
        innerHTML: target,
        duration: 2,
        snap: { innerHTML: 1 },
        ease: "power3.out",
        delay: 0.5 + (i * 0.2)
      })
    })

    // Animate Text Sections on Scroll
    const textSections = gsap.utils.toArray('.narrative-section')
    textSections.forEach((section) => {
      gsap.fromTo(section, 
        { opacity: 0, y: 50 },
        {
          opacity: 1, 
          y: 0,
          duration: 1.5,
          ease: "power3.out",
          scrollTrigger: {
            trigger: section,
            start: "top 75%", // fade in when top is 75% down viewport
            end: "bottom 25%",
            toggleActions: "play reverse play reverse"
          }
        }
      )
    })

    // Animate Cards Reveal
    if (cardsContainerRef.current) {
      const cards = cardsContainerRef.current.children
      gsap.fromTo(cards, 
        { y: 100, opacity: 0, scale: 0.9 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1,
          stagger: 0.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: cardsContainerRef.current,
            start: "top 80%",
            end: "bottom 80%",
            toggleActions: "play none none reverse"
          }
        }
      )
    }
  }, [])

  return (
    <div id="dashboard-scroll-container" style={{ position: 'relative', width: '100%', minHeight: '100vh', background: '#030305', color: '#fff' }}>
      
      {/* 3D WebGL Background Fixed */}
      <DashboardScene />

      {/* Foreground Content */}
      <div style={{ position: 'relative', zIndex: 10 }}>
        
        {/* Navbar Minimal Fixed */}
        <nav style={{
          position: 'fixed', top: 0, left: 0, width: '100%', 
          padding: '30px 50px', display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', zIndex: 100,
          background: 'linear-gradient(to bottom, rgba(3,3,5,0.8) 0%, rgba(3,3,5,0) 100%)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)'
        }}>
          <span 
            className="magnetic"
            onClick={() => navigate('/')}
            style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: '#fff', letterSpacing: '4px', cursor: 'none' }}>
            RANKAURA
          </span>
          <span style={{ fontFamily: 'Sora', fontSize: '13px', color: '#FFB347' }}>DASHBOARD</span>
        </nav>

        {/* SECTION 1: OVERVIEW */}
        <div style={{ minHeight: '150vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '120px 50px 100px 50px', maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ marginBottom: '80px' }}>
            <SplitText 
              text={[`SYSTEM INITIALIZED,`, user?.displayName?.toUpperCase() || 'CHAMPION']} 
              className="dash-header"
            />
            <style>{`
              .dash-header .split-line-inner {
                font-family: 'Bebas Neue';
                font-size: clamp(60px, 8vw, 100px);
                line-height: 0.9;
                color: #fff;
              }
              .dash-header .split-line:first-child .split-line-inner {
                color: rgba(255,255,255,0.3);
              }
            `}</style>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px' }}>
            {[
              { label: 'GLOBAL RANK', target: Math.max(1, 8450 - totalAura), color: '#FFB347' },
              { label: 'AURA POINTS', target: totalAura, color: '#00D4FF' },
              { label: 'STREAK', target: 14, color: '#7B2FBE' }
            ].map((stat, i) => (
              <div key={i} className="glass-panel" style={{ padding: '40px', borderRadius: '24px', background: 'rgba(255,255,255,0.02)', backdropFilter: 'blur(20px)' }}>
                <p style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.5)', letterSpacing: '2px', marginBottom: '16px' }}>{stat.label}</p>
                <h2 
                  ref={el => statsRef.current[i] = el}
                  data-target={stat.target}
                  style={{ fontFamily: 'Bebas Neue', fontSize: '80px', color: stat.color, margin: 0, lineHeight: 1 }}
                >
                  0
                </h2>
              </div>
            ))}
          </div>
          
          <div style={{ marginTop: '100px', display: 'flex', justifyContent: 'center' }}>
            <p style={{ fontFamily: 'Sora', fontSize: '12px', color: 'rgba(255,255,255,0.3)', letterSpacing: '4px' }}>SCROLL TO DECRYPT NETWORK LOGS ↓</p>
          </div>
        </div>

        {/* SECTION 2: RANK PROGRESSION SCROLL (CAMPUS -> CITY -> STATE -> GLOBAL) */}
        <div style={{ minHeight: '800vh', position: 'relative' }}>
          
          <div style={{ height: '100vh', padding: '0 50px', maxWidth: '1400px', margin: '0 auto', display: 'flex', alignItems: 'center' }}>
            <div className="narrative-section" style={{ width: '50%' }}>
               <h3 style={{ fontFamily: 'Sora', color: '#00D4FF', fontSize: '14px', letterSpacing: '2px', marginBottom: '20px' }}>RANK PROGRESSION</h3>
               <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '60px', lineHeight: '1', marginBottom: '30px' }}>
                 DOMINATE YOUR <br/><span style={{ color: '#FFB347' }}>LOCAL CAMPUS</span>
               </h2>
               <p style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.6)', lineHeight: '1.6', maxWidth: '400px' }}>
                 Your journey begins locally. Outperform your peers at SRM University to unlock the City Phase. The algorithm is always watching.
               </p>
            </div>
          </div>

          <div style={{ height: '100vh', display: 'flex', alignItems: 'center', padding: '0 50px', maxWidth: '1400px', margin: '0 auto', justifyContent: 'flex-end', marginTop: '200vh' }}>
             <div className="narrative-section" style={{ width: '50%', textAlign: 'right' }}>
               <h3 style={{ fontFamily: 'Sora', color: '#7B2FBE', fontSize: '14px', letterSpacing: '2px', marginBottom: '20px' }}>CITY & STATE PHASES</h3>
               <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '60px', lineHeight: '1', marginBottom: '30px' }}>
                 EXPAND YOUR <br/><span style={{ color: '#00D4FF' }}>TERRITORY</span>
               </h2>
               <p style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.6)', lineHeight: '1.6', maxWidth: '400px', marginLeft: 'auto' }}>
                 Top 100 in the campus? Welcome to the big leagues. Compete across Chennai, then Tamil Nadu. The competition is fierce.
               </p>
             </div>
          </div>
          
          <div style={{ height: '100vh', display: 'flex', alignItems: 'center', padding: '0 50px', maxWidth: '1400px', margin: '0 auto', marginTop: '200vh' }}>
             <div className="narrative-section" style={{ width: '50%' }}>
               <h3 style={{ fontFamily: 'Sora', color: '#FF6B6B', fontSize: '14px', letterSpacing: '2px', marginBottom: '20px' }}>NATIONAL PHASE</h3>
               <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '60px', lineHeight: '1', marginBottom: '30px' }}>
                 CONQUER <br/><span style={{ color: '#FFFFFF' }}>ALL OF INDIA</span>
               </h2>
               <p style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.6)', lineHeight: '1.6', maxWidth: '400px' }}>
                 Only the top 1% reach this echelon. Prove your worth on the national leaderboard and etch your name in the Hall of Fame.
               </p>
             </div>
          </div>
        </div>

        {/* SECTION 3: LEARNING MODULES */}
        <div style={{ minHeight: '100vh', padding: '100px 50px', maxWidth: '1400px', margin: '0 auto', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ marginBottom: '60px' }}>
            <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '60px', color: '#fff' }}>ACTIVE <span style={{ color: '#FFB347' }}>OPERATIONS</span></h2>
            <p style={{ fontFamily: 'Sora', color: 'rgba(255,255,255,0.5)' }}>Select your next module and begin the transmission.</p>
          </div>

          <div ref={cardsContainerRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
            <div onClick={() => navigate('/subject/dsa')}>
              <HoverCard 
                title="DSA" 
                subtitle="MODULE 01"
                color="#00D4FF"
                hiddenContent={{
                  title: "TOP 100 QUESTIONS",
                  desc: "Arrays, Graphs, DP. Conquer the interview.",
                  btnText: "RESUME"
                }}
              />
            </div>
            <div onClick={() => navigate('/subject/frontend')}>
              <HoverCard 
                title="FRONTEND" 
                subtitle="MODULE 02"
                color="#FFB347"
                hiddenContent={{
                  title: "CINEMATIC UI",
                  desc: "React, WebGL, GSAP. Build award-winning sites.",
                  btnText: "START NOW"
                }}
              />
            </div>
            <div onClick={() => navigate('/subject/backend')}>
              <HoverCard 
                title="BACKEND" 
                subtitle="MODULE 03"
                color="#FF6B6B"
                hiddenContent={{
                  title: "SCALABLE SYSTEMS",
                  desc: "Node, Go, Microservices & Databases.",
                  btnText: "START NOW"
                }}
              />
            </div>
            <div onClick={() => navigate('/subject/ai-ml')}>
              <HoverCard 
                title="MACHINE LEARNING" 
                subtitle="MODULE 04"
                color="#7B2FBE"
                hiddenContent={{
                  title: "NEURAL NETWORKS",
                  desc: "Build AI models from scratch.",
                  btnText: "START NOW"
                }}
              />
            </div>
            
            {/* Hall of Fame */}
            <div onClick={() => navigate('/leaderboard')} style={{ gridColumn: '1 / -1' }}>
              <HoverCard 
                title="HALL OF FAME" 
                subtitle={`${totalAura} TOTAL AURA POINTS`}
                color="#FFFFFF"
                hiddenContent={{
                  title: "GLOBAL RANKINGS",
                  desc: "Check your College, City, State, and Global Ranks.",
                  btnText: "ENTER THE HALL"
                }}
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

