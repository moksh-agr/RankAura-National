import React, { useMemo, useState } from 'react'
import { signInWithPopup, signInWithRedirect, GoogleAuthProvider } from 'firebase/auth'
import { auth } from '../lib/firebase'

export default function Login() {
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleGoogleLogin = async () => {
    setError(null)
    setLoading(true)
    const provider = new GoogleAuthProvider()
    
    try {
      // Try popup first (works on desktop browsers)
      await signInWithPopup(auth, provider)
    } catch (popupError) {
      console.warn('Popup sign-in failed, trying redirect...', popupError.code)
      
      // If popup was blocked or failed, fall back to full-page redirect
      if (
        popupError.code === 'auth/popup-blocked' ||
        popupError.code === 'auth/popup-closed-by-user' ||
        popupError.code === 'auth/cancelled-popup-request' ||
        popupError.code === 'auth/internal-error'
      ) {
        try {
          await signInWithRedirect(auth, provider)
        } catch (redirectError) {
          console.error('Redirect sign-in also failed:', redirectError)
          setError('Authentication failed. Please try again.')
          setLoading(false)
        }
      } else {
        console.error('Google sign-in error:', popupError)
        setError(popupError.message || 'Authentication failed.')
        setLoading(false)
      }
    }
  }

  // Generate 50 random stars once on mount
  const stars = useMemo(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      top: Math.random() * 100,
      left: Math.random() * 100,
      size: Math.random() * 2 + 1,
      delay: Math.random() * 5,
      duration: Math.random() * 3 + 2,
    }))
  }, [])

  return (
    <div style={styles.wrapper}>
      {/* Background stars */}
      {stars.map((star) => (
        <div
          key={star.id}
          style={{
            position: 'absolute',
            top: `${star.top}%`,
            left: `${star.left}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            borderRadius: '50%',
            background: '#ffffff',
            animation: `starPulse ${star.duration}s ease-in-out ${star.delay}s infinite`,
            pointerEvents: 'none',
          }}
        />
      ))}

      {/* Login card */}
      <div style={styles.card}>
        <h1 style={styles.title}>RANKAURA</h1>
        <p style={styles.subtitle}>LEARN. RANK. DOMINATE.</p>
        <div style={styles.divider} />
        <button style={styles.button} onClick={handleGoogleLogin}>
          Continue with Google
        </button>
        <p style={styles.terms}>
          By signing in, you agree to RankAura's terms
        </p>
      </div>

      {/* Keyframe animation injected via style tag */}
      <style>{`
        @keyframes starPulse {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.8; }
        }
      `}</style>
    </div>
  )
}

const styles = {
  wrapper: {
    position: 'fixed',
    inset: 0,
    background: '#05050A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  card: {
    position: 'relative',
    zIndex: 10,
    background: 'rgba(255,255,255,0.05)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255,183,71,0.3)',
    borderRadius: '24px',
    padding: '60px 48px',
    width: '420px',
    textAlign: 'center',
  },
  title: {
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: '56px',
    color: '#FFB347',
    letterSpacing: '4px',
    margin: 0,
    lineHeight: 1,
  },
  subtitle: {
    fontFamily: "'Sora', sans-serif",
    fontSize: '13px',
    color: '#F0F0F0',
    opacity: 0.5,
    letterSpacing: '3px',
    marginTop: '12px',
  },
  divider: {
    width: '100%',
    height: '1px',
    background: 'rgba(255,183,71,0.15)',
    margin: '32px 0',
  },
  button: {
    background: '#FFB347',
    color: '#05050A',
    fontFamily: "'Sora', sans-serif",
    fontWeight: 700,
    fontSize: '15px',
    padding: '16px 0',
    width: '100%',
    borderRadius: '50px',
    border: 'none',
    cursor: 'pointer',
    transition: 'transform 0.2s, opacity 0.2s',
  },
  terms: {
    fontFamily: "'Sora', sans-serif",
    fontSize: '11px',
    color: '#F0F0F0',
    opacity: 0.3,
    marginTop: '20px',
  },
}
