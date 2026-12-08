import { useState } from 'react'
import { prefersReducedMotion } from '../format.js'

// Обгортає сторінку. Коли off = true, «вимикає» її, як старий телевізор,
// і після завершення анімації показує fallback.
export default function TvShutdown({ off, fallback, className = '', children }) {
  const [ended, setEnded] = useState(false)

  if (off && (ended || prefersReducedMotion())) return fallback

  return (
    <div
      data-testid="tv-screen"
      className={`origin-center ${off ? 'animate-tv-off' : ''} ${className}`}
      onAnimationEnd={(e) => {
        if (off && e.target === e.currentTarget && e.animationName === 'tv-off') setEnded(true)
      }}
    >
      {children}
    </div>
  )
}
