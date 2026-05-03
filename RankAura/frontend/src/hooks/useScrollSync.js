import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger)

export default function useScrollSync() {
  const lenisRef = useRef(null)

  useEffect(() => {
    // Cinematic, buttery smooth scroll configuration
    const lenis = new Lenis({
      duration: 2.0, // increased for smoother glide
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Expo.easeOut
      smoothTouch: true,
      touchMultiplier: 2,
    })
    lenisRef.current = lenis

    lenis.on('scroll', ScrollTrigger.update)

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000)
    })
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenis.destroy()
      gsap.ticker.remove()
    }
  }, [])

  return lenisRef
}
