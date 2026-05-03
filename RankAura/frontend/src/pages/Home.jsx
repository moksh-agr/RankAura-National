import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import useScrollSync from '../hooks/useScrollSync'
import HeroScene from '../components/webgl/HeroScene'
import SplitText from '../components/ui/SplitText'
import useUserStore from '../store/userStore'
import { auth } from '../lib/firebase'
import { signOut } from 'firebase/auth'

gsap.registerPlugin(ScrollTrigger)

export default function Home() {
  const navigate = useNavigate()
  const { user } = useUserStore()
  
  const blobRef = useRef(null)
  const cameraRef = useRef({ z: 6 })
  const petalsRef = useRef(null)
  const streamsRef = useRef(null)
  const dustCanvasRef = useRef(null)
  const scrollContainerRef = useRef(null)
  const flashOverlayRef = useRef(null)
  
  // Track if text has exploded
  const hasExploded = useRef(false)

  useScrollSync()

  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Continuous Massive 3D Camera Fly-through
      // This eliminates ALL dead space. The camera is constantly flying 
      // through the starfield and floating geometries.
      gsap.to(cameraRef.current, {
        z: -100, 
        ease: 'none',
        scrollTrigger: {
          trigger: '.scroll-section',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
        }
      })

      if (blobRef.current) {
        // Explode the blob into shards/petals
        gsap.to(blobRef.current.material.uniforms.uExplode, {
          value: 15.0, // Massive shatter displacement
          ease: 'power3.in',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '5% top',
            end: '25% top',
            scrub: true,
          }
        })
        
        // Moderate scale so it expands while shattering
        gsap.fromTo(blobRef.current.scale, 
          { x: 1, y: 1, z: 1 },
          {
            x: 8, y: 8, z: 8,
            ease: 'power3.in',
            scrollTrigger: {
              trigger: '.scroll-section',
              start: '5% top',
              end: '25% top',
              scrub: true,
            }
          }
        )
        
        // Fade out the blob as we fly through the shattered pieces
        gsap.to(blobRef.current.material.uniforms.uOpacity, {
          value: 0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '15% top',
            end: '25% top',
            scrub: true,
          }
        })
      }

      if (petalsRef.current) {
        // Fade in petals right as the explosion happens
        gsap.to(petalsRef.current.material.uniforms.uOpacity, {
          value: 1.0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '15% top',
            end: '25% top',
            scrub: true,
          }
        })

        // Splash petals outward
        gsap.to(petalsRef.current.material.uniforms.uSplash, {
          value: 1.0,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '15% top',
            end: '35% top',
            scrub: true,
          }
        })

        // Fade out petals as we pass through them
        gsap.to(petalsRef.current.material.uniforms.uOpacity, {
          value: 0.0,
          ease: 'power2.in',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '30% top',
            end: '40% top',
            scrub: true,
          }
        })
      }

      // Fast tiny particle explosion for Hero Text
      gsap.to('.hero-title-container', {
        opacity: 0,
        scale: 0.8,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: '.scroll-section',
          start: '2% top',
          end: '10% top',
          scrub: true,
          onUpdate: (self) => {
            if (self.progress > 0.1 && !hasExploded.current) {
              hasExploded.current = true
              triggerDustExplosion()
            } else if (self.progress <= 0.1 && hasExploded.current) {
              hasExploded.current = false // Reset if scrolled back up
            }
          }
        }
      })

      // "The Boat" style lightning flash transition at 30% to welcome us to the bright place
      gsap.to(flashOverlayRef.current, {
        opacity: 1,
        duration: 0.1,
        yoyo: true,
        repeat: 3,
        ease: 'rough({ template: none.out, strength: 2, points: 20, taper: none, randomize: true, clamp: false })',
        scrollTrigger: {
          trigger: '.scroll-section',
          start: '20% top',
          toggleActions: 'play none none reverse'
        }
      })

      // Lusion style data streams / warp speed lines between 25% and 50%
      if (streamsRef.current) {
        gsap.to(streamsRef.current.material.uniforms.uOpacity, {
          value: 1.0,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '25% top',
            end: '30% top',
            scrub: true,
          }
        })
        
        gsap.to(streamsRef.current.material.uniforms.uSpeed, {
          value: 1.0,
          ease: 'power4.in',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '25% top',
            end: '40% top',
            scrub: true,
          }
        })

        gsap.to(streamsRef.current.material.uniforms.uOpacity, {
          value: 0.0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.scroll-section',
            start: '45% top',
            end: '50% top',
            scrub: true,
          }
        })
      }

      // 2. Horizontal Scroll Section with zooming cards
      const cards = gsap.utils.toArray('.h-card')
      const totalWidth = cards.length * 500 + (cards.length - 1) * 40
      
      gsap.to('.h-scroll-track', {
        x: () => -(totalWidth - window.innerWidth + 200),
        ease: 'none',
        scrollTrigger: {
          trigger: '.h-scroll-container',
          start: 'top top',
          end: '+=4000', // Very long scroll for immersion
          scrub: 1,
          pin: true,
          anticipatePin: 1
        }
      })

      // Animate individual cards scaling as they scroll horizontally
      cards.forEach((card, i) => {
        gsap.fromTo(card,
          { scale: 0.6, opacity: 0.2, filter: 'blur(10px)' },
          {
            scale: 1, opacity: 1, filter: 'blur(0px)',
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              containerAnimation: ScrollTrigger.getById(card.id), // Link to horizontal track
              start: 'left right',
              end: 'center center',
              scrub: true
            }
          }
        )
        // Zoom out drastically as it leaves
        gsap.to(card, {
          scale: 2, opacity: 0, filter: 'blur(20px)',
          ease: 'power2.in',
          scrollTrigger: {
            trigger: card,
            containerAnimation: ScrollTrigger.getById(card.id),
            start: 'center center',
            end: 'right left',
            scrub: true
          }
        })
      })

      // 3. Statement Parallax zooming out
      gsap.fromTo('.parallax-statement', 
        { scale: 4, opacity: 0 },
        {
          scale: 1, opacity: 1,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: '.statement-section',
            start: 'top 80%',
            end: 'center center',
            scrub: true,
          }
        }
      )

      // 4. Massive Portal Zoom out for the footer
      gsap.fromTo('.portal-cta',
        { scale: 50, opacity: 0, rotationX: 90 },
        {
          scale: 1, opacity: 1, rotationX: 0,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.footer-section',
            start: 'top bottom',
            end: 'center center',
            scrub: true
          }
        }
      )
    }, scrollContainerRef)

    return () => ctx.revert()
  }, [])

  // Canvas Dust Explosion Logic
  const triggerDustExplosion = () => {
    const canvas = dustCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles = []
    // The text is roughly on the left side vertically centered
    const originX = window.innerWidth * 0.3
    const originY = window.innerHeight * 0.5

    for (let i = 0; i < 2000; i++) {
      particles.push({
        x: originX + (Math.random() - 0.5) * 400, // Spread across text width
        y: originY + (Math.random() - 0.5) * 200, // Spread across text height
        vx: (Math.random() - 0.5) * 40, // Violent explosion outward
        vy: (Math.random() - 0.5) * 40,
        size: Math.random() * 2 + 1,
        life: 1.0,
        decay: Math.random() * 0.05 + 0.02,
        color: Math.random() > 0.8 ? '#FFB347' : '#FFFFFF' // Mostly white, some gold
      })
    }

    const animateDust = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      let alive = false

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        if (p.life > 0) {
          alive = true
          p.x += p.vx
          p.y += p.vy
          p.vx *= 0.95 // Friction
          p.vy *= 0.95
          p.life -= p.decay
          
          ctx.globalAlpha = Math.max(0, p.life)
          ctx.fillStyle = p.color
          ctx.fillRect(p.x, p.y, p.size, p.size)
        }
      }

      if (alive) {
        requestAnimationFrame(animateDust)
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
    animateDust()
  }

  return (
    <div ref={scrollContainerRef} style={{ position: 'relative', background: '#030305', overflow: 'hidden' }}>
      
      {/* 2D Dust Particle Canvas */}
      <canvas 
        ref={dustCanvasRef}
        style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          zIndex: 11, pointerEvents: 'none'
        }}
      />

      {/* Lightning Flash Overlay */}
      <div 
        ref={flashOverlayRef}
        style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: '#FFFFFF', opacity: 0, zIndex: 50, pointerEvents: 'none'
        }}
      />

      <HeroScene blobRef={blobRef} cameraRef={cameraRef} petalsRef={petalsRef} streamsRef={streamsRef} />

      <nav style={{
        position: 'fixed', top: 0, left: 0, width: '100%', 
        padding: '30px 50px', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', zIndex: 100, mixBlendMode: 'difference', pointerEvents: 'none'
      }}>
        <span style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: '#fff', letterSpacing: '4px' }}>
          RANKAURA
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '30px', pointerEvents: 'auto' }}>
          <span style={{ fontFamily: 'Sora', color: '#fff', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '2px' }}>
            {user?.displayName}
          </span>
          <button 
            className="magnetic"
            onClick={() => signOut(auth)} 
            style={{
              fontFamily: 'Sora', fontSize: '12px', color: '#030305', 
              background: '#fff', border: 'none', padding: '12px 28px', 
              borderRadius: '50px', fontWeight: 600, letterSpacing: '1px',
              cursor: 'none'
            }}>
            SIGN OUT
          </button>
        </div>
      </nav>

      <div className="scroll-section" style={{ position: 'relative', zIndex: 1, pointerEvents: 'none' }}>
        
        {/* Section 1: Hero (0 - 150vh) */}
        <section style={{ height: '150vh', position: 'relative' }}>
          <div className="hero-title-container" style={{ position: 'fixed', top: '50%', left: '50px', transform: 'translateY(-50%)', zIndex: 10 }}>
            <SplitText text={['REDEFINE', 'YOUR LIMITS.']} className="hero-title" />
            <style>{`
              .hero-title .split-line-inner {
                font-family: 'Bebas Neue';
                font-size: clamp(80px, 12vw, 200px);
                line-height: 0.85;
                color: #fff;
                text-transform: uppercase;
                letter-spacing: -2px;
                text-shadow: 0 0 40px rgba(0,0,0,0.9), 0 0 80px rgba(0,0,0,0.9), 0 10px 30px rgba(0,0,0,0.8);
              }
              .hero-title .split-line:nth-child(2) .split-line-inner {
                color: transparent;
                -webkit-text-stroke: 2px #FFB347;
                text-shadow: none;
              }
            `}</style>
          </div>
        </section>

        {/* Section 2: Immersive Engulf (150vh - 350vh) */}
        <section className="statement-section" style={{ height: '200vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="parallax-statement" style={{ textAlign: 'center', maxWidth: '1000px', zIndex: 10 }}>
            <SplitText text={["THE ULTIMATE", "INDIAN EDUCATION", "ARENA."]} className="statement-title" />
            <style>{`
              .statement-title .split-line-inner {
                font-family: 'Bebas Neue';
                font-size: clamp(60px, 8vw, 140px);
                line-height: 0.9;
                color: #030305;
                -webkit-text-stroke: 1px rgba(255,255,255,0.8);
                text-shadow: 0 0 40px rgba(255,255,255,0.4);
              }
            `}</style>
          </div>
        </section>

        {/* Section 3: Horizontal Scroll Curriculum */}
        <section className="h-scroll-container" style={{ height: '100vh', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
          <div className="h-scroll-track" style={{ display: 'flex', gap: '40px', paddingLeft: '100vw', paddingRight: '100vw', pointerEvents: 'auto' }}>
            
            {[
              { title: 'DATA STRUCTURES', desc: 'Master graphs, dynamic programming, and advanced trees to crush technical interviews.', color: '#00D4FF', num: '01' },
              { title: 'AI / ML NEURAL', desc: 'Build scalable machine learning models and dive deep into computer vision and NLP.', color: '#7B2FBE', num: '02' },
              { title: 'SYSTEM DESIGN', desc: 'Architect distributed systems, handle load balancing, and design microservices.', color: '#FF6B6B', num: '03' },
              { title: 'COMPETITIVE PROG', desc: 'Outpace the competition with advanced math, string hashing, and segment trees.', color: '#00FF88', num: '04' },
              { title: 'FULL STACK WEB', desc: 'React, Node, WebGL, and scalable databases. Build production-ready applications.', color: '#FFB347', num: '05' }
            ].map((sub, i) => (
              <div 
                key={i} 
                className="h-card glass-panel magnetic"
                onClick={() => navigate('/subject/dsa')}
                style={{ 
                  width: '500px', height: '600px',
                  padding: '60px', borderRadius: '32px',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                  borderTop: `4px solid ${sub.color}`,
                  cursor: 'none', flexShrink: 0,
                  background: 'rgba(255,255,255,0.02)'
                }}
              >
                <div style={{ fontFamily: 'Bebas Neue', fontSize: '120px', color: 'rgba(255,255,255,0.05)', lineHeight: 0.8 }}>
                  {sub.num}
                </div>
                <div>
                  <h3 style={{ fontFamily: 'Bebas Neue', fontSize: '64px', color: '#fff', margin: '0 0 20px 0', lineHeight: 1 }}>{sub.title}</h3>
                  <p style={{ fontFamily: 'Sora', fontSize: '18px', color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>{sub.desc}</p>
                </div>
                <div style={{ alignSelf: 'flex-end', color: sub.color, fontFamily: 'Bebas Neue', fontSize: '32px' }}>
                  EXPLORE →
                </div>
              </div>
            ))}

          </div>
        </section>

        {/* Section 4: Massive Portal Zoom CTA (100vh) */}
        <section className="footer-section" style={{ height: '150vh', display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: '1000px' }}>
          <div className="portal-cta" style={{ textAlign: 'center' }}>
            <h2 style={{ fontFamily: 'Bebas Neue', fontSize: '100px', color: '#fff', marginBottom: '40px' }}>YOUR JOURNEY BEGINS NOW.</h2>
            <button 
              className="magnetic"
              onClick={() => navigate('/select-path')}
              style={{
                pointerEvents: 'auto',
                fontFamily: 'Bebas Neue',
                fontSize: '80px',
                letterSpacing: '8px',
                background: 'transparent',
                color: '#FFB347',
                border: '2px solid #FFB347',
                padding: '40px 100px',
                borderRadius: '100px',
                cursor: 'none',
                transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#FFB347'
                e.currentTarget.style.color = '#030305'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.color = '#FFB347'
              }}
            >
              ENTER DASHBOARD
            </button>
          </div>
        </section>

      </div>
    </div>
  )
}

