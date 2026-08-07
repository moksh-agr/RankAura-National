import { useEffect } from 'react'
import { onAuthStateChanged, getRedirectResult } from 'firebase/auth'
import { auth } from '../lib/firebase'
import useUserStore from '../store/userStore'

export default function useAuth() {
  const { user, loading, setUser, setLoading } = useUserStore()

  useEffect(() => {
    // Handle redirect result (if user is returning from signInWithRedirect)
    getRedirectResult(auth).then((result) => {
      if (result?.user) {
        setUser(result.user)
      }
    }).catch((err) => {
      console.warn('Redirect result error:', err)
    })

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser)
      } else {
        setUser(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [setUser, setLoading])

  return { user, loading }
}
