import { useRef } from 'react'
import gsap from 'gsap'

export default function HoverCard({ title, subtitle, hiddenContent, color }) {
  const innerRef = useRef(null)

  const onEnter = () => {
    // 3D Flip to the back face
    gsap.to(innerRef.current, { 
      rotateY: 180, 
      scale: 1.05, 
      duration: 0.8, 
      ease: 'back.out(1.5)' 
    })
  }

  const onLeave = () => {
    // Flip back to the front face
    gsap.to(innerRef.current, { 
      rotateY: 0, 
      scale: 1, 
      duration: 0.8, 
      ease: 'back.out(1.5)' 
    })
  }

  return (
    <div 
      className="magnetic"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        perspective: '1500px', // Crucial for 3D depth
        height: '320px',
        cursor: 'none',
        borderRadius: '24px', // Prevent perspective clipping on corners
      }}
    >
      <div 
        ref={innerRef}
        style={{
          width: '100%', height: '100%',
          position: 'relative',
          transformStyle: 'preserve-3d', // Enables 3D faces
        }}
      >
        {/* Front Face (Dark/Glass) */}
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          backfaceVisibility: 'hidden',
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.05)',
          borderRadius: '24px',
          padding: '40px',
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
        }}>
          <span style={{ fontFamily: 'Bebas Neue', fontSize: '32px', color: color }}>
            {subtitle}
          </span>
          <h3 style={{ 
            fontFamily: 'Bebas Neue', 
            fontSize: title.length > 10 ? '42px' : '64px', 
            color: '#fff', 
            margin: 0, 
            lineHeight: 1,
            wordWrap: 'break-word'
          }}>
            {title}
          </h3>
        </div>

        {/* Back Face (Bright Color) */}
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          backfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          background: color,
          borderRadius: '24px',
          padding: '40px',
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
          textAlign: 'center',
          boxShadow: `0 0 50px ${color}40`, // Glowing shadow matching the color
        }}>
          <h4 style={{ fontFamily: 'Sora', fontSize: '20px', fontWeight: 800, color: '#030305', marginBottom: '16px' }}>
            {hiddenContent.title}
          </h4>
          <p style={{ fontFamily: 'Sora', fontSize: '15px', fontWeight: 600, color: 'rgba(3,3,3,0.8)', marginBottom: '24px', lineHeight: 1.5 }}>
            {hiddenContent.desc}
          </p>
          <button style={{
            background: '#030305', color: '#fff',
            fontFamily: 'Bebas Neue', fontSize: '24px', letterSpacing: '2px',
            border: 'none', padding: '12px 32px', borderRadius: '50px',
            cursor: 'none', transition: 'transform 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
            {hiddenContent.btnText}
          </button>
        </div>

      </div>
    </div>
  )
}
