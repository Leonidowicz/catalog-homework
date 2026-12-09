import { useEffect, useId, useState } from 'react'
import { getTheme, onThemeChangedElsewhere, setTheme } from '../theme.js'

// Скло вікна (у координатах viewBox 0 0 100 100) і планки жалюзі, що його закривають.
const GLASS = { x: 18, y: 24, width: 64, height: 54 }
const SLATS = 6
const SLAT_H = GLASS.height / SLATS
const SLAT_STAGGER_MS = 50

// Перемикач теми — мультяшне вікно. Світла тема: жалюзі підняті, світить сонце.
// Темна: жалюзі опущені, сонця не видно. Клік опускає або піднімає жалюзі планка за планкою.
export default function ThemeToggle() {
  const [theme, setThemeState] = useState(getTheme)
  const dark = theme === 'dark'
  // Символи з useId (двокрапки тощо) прибираємо, щоб посилання url(#…) у SVG працювало напевно.
  const clipId = `glass-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  // Тему змінили в іншій вкладці: жалюзі тут теж опускаються чи піднімаються, без перезавантаження.
  useEffect(() => onThemeChangedElsewhere(setThemeState), [])

  function toggle() {
    const next = dark ? 'light' : 'dark'
    setTheme(next)
    setThemeState(next)
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Темна тема"
      title={dark ? 'Підняти жалюзі: світла тема' : 'Опустити жалюзі: темна тема'}
      onClick={toggle}
      className="cursor-pointer rounded-2xl transition duration-200 ease-out hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-sun focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="block size-18 drop-shadow-[4px_4px_0_var(--color-ink)] sm:size-22"
      >
        <defs>
          <linearGradient id={`${clipId}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--sky-light)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--sky)' }} />
          </linearGradient>
          <clipPath id={clipId}>
            <rect {...GLASS} />
          </clipPath>
        </defs>

        {/* Рама */}
        <rect x="9" y="12" width="82" height="74" rx="10" strokeWidth="5" className="fill-white stroke-ink dark:fill-cream" />

        {/* Скло з небом і сонцем */}
        <rect {...GLASS} rx="3" fill={`url(#${clipId}-sky)`} />
        <g strokeLinecap="round" clipPath={`url(#${clipId})`} className="stroke-ink">
          <g strokeWidth="3">
            <line x1="62" y1="29" x2="62" y2="33" />
            <line x1="62" y1="57" x2="62" y2="61" />
            <line x1="46" y1="45" x2="50" y2="45" />
            <line x1="74" y1="45" x2="78" y2="45" />
            <line x1="50.7" y1="33.7" x2="53.5" y2="36.5" />
            <line x1="70.5" y1="53.5" x2="73.3" y2="56.3" />
            <line x1="50.7" y1="56.3" x2="53.5" y2="53.5" />
            <line x1="70.5" y1="36.5" x2="73.3" y2="33.7" />
          </g>
          <circle cx="62" cy="45" r="9" strokeWidth="3" className="fill-sun" />
          <circle cx="58.8" cy="43.5" r="1.4" className="fill-ink stroke-none" />
          <circle cx="65.2" cy="43.5" r="1.4" className="fill-ink stroke-none" />
          <path d="M58 47.5 Q62 51.5 66 47.5" fill="none" strokeWidth="2" />
          {/* Хмаринка */}
          <path
            d="M24 66 a5 5 0 0 1 6 -6 a7 7 0 0 1 13 2 a4 4 0 0 1 1 8 h-18 a4 4 0 0 1 -2 -4 z"
            strokeWidth="2.5"
            strokeLinejoin="round"
            className="fill-white"
          />

          {/* Жалюзі: підняті планки ховаються над склом під карнизом */}
          {Array.from({ length: SLATS }, (_, i) => (
            <rect
              key={i}
              data-testid="blind-slat"
              x={GLASS.x - 2}
              y={GLASS.y + i * SLAT_H}
              width={GLASS.width + 4}
              height={SLAT_H + 0.5}
              rx="1.5"
              strokeWidth="2.5"
              className="fill-blind transition-transform duration-[450ms] ease-in-out motion-reduce:transition-none"
              style={{
                transform: `translateY(${dark ? 0 : -(i + 1) * SLAT_H}px)`,
                // Опускаються — першою верхня планка, піднімаються — першою нижня.
                transitionDelay: `${(dark ? i : SLATS - 1 - i) * SLAT_STAGGER_MS}ms`,
              }}
            />
          ))}
        </g>
        <rect {...GLASS} rx="3" fill="none" strokeWidth="4" className="stroke-ink" />

        {/* Карниз і шнурок */}
        <rect x="13" y="17" width="74" height="9" rx="3" strokeWidth="4" className="fill-blind stroke-ink" />
        <line x1="85" y1="26" x2="85" y2="56" strokeWidth="2" className="stroke-ink" />
        <circle cx="85" cy="58" r="2.8" strokeWidth="2" className="fill-pink stroke-ink" />

        {/* Підвіконня */}
        <rect x="4" y="82" width="92" height="10" rx="3" strokeWidth="5" className="fill-white stroke-ink dark:fill-cream" />
      </svg>
    </button>
  )
}
