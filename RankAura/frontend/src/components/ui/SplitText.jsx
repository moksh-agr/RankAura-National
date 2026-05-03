import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function SplitText({ text, className = "", delay = 0 }) {
  const containerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return
    const lines = containerRef.current.querySelectorAll('.split-line-inner')
    
    gsap.fromTo(lines, 
      { y: '100%', rotateX: -30, opacity: 0 },
      { 
        y: '0%', rotateX: 0, opacity: 1, 
        duration: 1.2, 
        stagger: 0.1, 
        delay,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 85%',
        }
      }
    )
  }, [delay])

  // Split text by lines (simple split by \n or array)
  const linesArray = Array.isArray(text) ? text : text.split('\n')

  return (
    <div ref={containerRef} className={className}>
      {linesArray.map((line, i) => (
        <div key={i} className="split-line" style={{ overflow: 'hidden', perspective: '1000px' }}>
          <div className="split-line-inner" style={{ display: 'block', transformOrigin: 'top center' }}>
            {line}
          </div>
        </div>
      ))}
    </div>
  )
}
