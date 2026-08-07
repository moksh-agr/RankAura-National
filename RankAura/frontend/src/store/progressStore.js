import { create } from 'zustand'

// Zustand store to manage independent progression for each learning domain
const useProgressStore = create((set, get) => ({
  progress: {
    dsa: { rank: 'Unranked', points: 0, solved: [], bookmarked: [] },
    'ai-ml': { rank: 'Unranked', points: 0, solved: [], bookmarked: [] },
    'system-design': { rank: 'Unranked', points: 0, solved: [], bookmarked: [] },
    frontend: { rank: 'Unranked', points: 0, solved: [], bookmarked: [] },
    backend: { rank: 'Unranked', points: 0, solved: [], bookmarked: [] },
    battle: { rank: 'Unranked', points: 0, solved: [], bookmarked: [] },
  },

  toggleBookmark: (domainId, problemId) => set((state) => {
    const domainProgress = state.progress[domainId] || { rank: 'Unranked', points: 0, solved: [], bookmarked: [] }
    const bookmarked = domainProgress.bookmarked || []
    
    if (bookmarked.includes(problemId)) {
      return {
        progress: {
          ...state.progress,
          [domainId]: { ...domainProgress, bookmarked: bookmarked.filter(id => id !== problemId) }
        }
      }
    } else {
      return {
        progress: {
          ...state.progress,
          [domainId]: { ...domainProgress, bookmarked: [...bookmarked, problemId] }
        }
      }
    }
  }),

  // Calculate rank based on points
  getRankFromPoints: (points) => {
    if (points >= 500) return 'Diamond'
    if (points >= 250) return 'Platinum'
    if (points >= 100) return 'Gold'
    if (points >= 50) return 'Silver'
    if (points > 0) return 'Bronze'
    return 'Unranked'
  },

  // Mark a problem as solved and add points
  submitSolution: (domainId, problemId, pointsAwarded = 10) => set((state) => {
    const domainProgress = state.progress[domainId] || { rank: 'Unranked', points: 0, solved: [] }
    
    // Prevent double rewarding for the same problem
    if (domainProgress.solved.includes(problemId)) {
      return state
    }

    const newPoints = domainProgress.points + pointsAwarded
    const newRank = get().getRankFromPoints(newPoints)

    return {
      progress: {
        ...state.progress,
        [domainId]: {
          ...domainProgress,
          points: newPoints,
          rank: newRank,
          solved: [...domainProgress.solved, problemId]
        }
      }
    }
  }),

  // Handle battle point changes
  updateBattlePoints: (pointsChange) => set((state) => {
    const battleProgress = state.progress.battle || { rank: 'Unranked', points: 0, solved: [], bookmarked: [] }
    const newPoints = Math.max(0, battleProgress.points + pointsChange) // Floor at 0
    const newRank = get().getRankFromPoints(newPoints)

    return {
      progress: {
        ...state.progress,
        battle: {
          ...battleProgress,
          points: newPoints,
          rank: newRank,
        }
      }
    }
  }),
}))

export default useProgressStore
