import { useState, useEffect } from 'react'

export default function AppLoader() {
  const [phase, setPhase] = useState('in') // 'in' | 'zoom' | 'done'

  useEffect(() => {
    // Phase 1: Letters fade in (handled by CSS animation on mount)
    // Phase 2: After 1.5s total, zoom through
    const t1 = setTimeout(() => setPhase('zoom'), 1500)
    // Phase 3: After zoom completes, remove from DOM
    const t2 = setTimeout(() => setPhase('done'), 2300)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  if (phase === 'done') return null

  return (
    <>
      <style>{`
        @keyframes loaderCharIn {
          0% { opacity: 0; transform: translateY(20px) scale(1.3); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes loaderZoom {
          0% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(40); }
        }
        @keyframes loaderBgOut {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
        .loader-container {
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
          background: #030305; z-index: 999999;
          display: flex; align-items: center; justify-content: center;
          pointer-events: none;
        }
        .loader-container.zoom-phase {
          animation: loaderBgOut 0.5s ease-out 0.3s forwards;
        }
        .loader-text {
          display: flex; gap: 8px;
          font-family: 'Bebas Neue', sans-serif; font-size: clamp(40px, 8vw, 120px);
          color: #FFB347; letter-spacing: 8px;
          will-change: transform, opacity;
        }
        .loader-text.zoom-phase {
          animation: loaderZoom 0.8s cubic-bezier(0.4, 0, 1, 1) forwards;
        }
        .loader-char {
          display: inline-block;
          opacity: 0;
          will-change: transform, opacity;
          animation: loaderCharIn 0.5s ease-out forwards;
        }
      `}</style>
      <div className={`loader-container ${phase === 'zoom' ? 'zoom-phase' : ''}`}>
        <div className={`loader-text ${phase === 'zoom' ? 'zoom-phase' : ''}`}>
          {['R','A','N','K','A','U','R','A'].map((char, i) => (
            <span 
              key={i} 
              className="loader-char"
              style={{ animationDelay: `${i * 0.06}s` }}
            >
              {char}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
