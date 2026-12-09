import { useRef } from 'react'
import { prefersReducedMotion } from '../format.js'

// Поки Enter утримують: червоніє за 2 с і далі лишається червоною; після відпускання — 0,5 с назад.
const BLUSH_MS = 2000
const FADE_BACK_MS = 500
const SHAKE_STEP_MS = 400

function themeColor(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

// Enter у полі не шукає, а підказує натиснути кнопку: поки клавішу тримають, кнопка трясеться
// і червоніє. У режимі зменшення анімацій — лише колір.
function useEnterNudge(buttonRef) {
  const holding = useRef(false)
  const anims = useRef([])

  function stopAll() {
    for (const a of anims.current) a.cancel()
    anims.current = []
  }

  function press() {
    const button = buttonRef.current
    if (!button || holding.current) return
    holding.current = true
    // Якщо попереднє повернення кольору ще йде, червоніння починається з поточного відтінку.
    const from = getComputedStyle(button).backgroundColor
    stopAll()
    const blush = button.animate([{ backgroundColor: from }, { backgroundColor: themeColor('--color-blood') }], {
      duration: BLUSH_MS,
      easing: 'linear',
      fill: 'forwards',
    })
    anims.current.push(blush)
    if (prefersReducedMotion()) return
    // transform, а не translate: підйом при наведенні (Tailwind translate) не конфліктує з трусінням.
    const shake = button.animate(
      [
        { transform: 'translateX(0) rotate(0)' },
        { transform: 'translateX(-6px) rotate(-2deg)' },
        { transform: 'translateX(6px) rotate(2deg)' },
        { transform: 'translateX(-4px) rotate(-1deg)' },
        { transform: 'translateX(4px) rotate(1deg)' },
        { transform: 'translateX(0) rotate(0)' },
      ],
      { duration: SHAKE_STEP_MS, iterations: Infinity, easing: 'ease-in-out' },
    )
    anims.current.push(shake)
  }

  function release() {
    const button = buttonRef.current
    if (!button || !holding.current) return
    holding.current = false
    // Повертаємось із того відтінку, якого встигли досягти.
    const reached = getComputedStyle(button).backgroundColor
    stopAll()
    const back = button.animate([{ backgroundColor: reached }, { backgroundColor: themeColor('--color-portal') }], {
      duration: FADE_BACK_MS,
      easing: 'linear',
    })
    anims.current.push(back)
  }

  return {
    onKeyDown(e) {
      if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
      e.preventDefault()
      // Автоповтор клавіші не перезапускає анімацію.
      if (!e.repeat) press()
    },
    onKeyUp(e) {
      if (e.key === 'Enter') release()
    },
    // Фокус пішов, поки Enter тримали (напр., перемкнули вікно) — keyup сюди вже не прийде.
    onBlur: release,
  }
}

// Не <form>: пошук запускає лише кнопка «Шукати», Enter у полі нічого не відправляє.
export default function SearchBar({ value, onChange, onSearch, searching, error }) {
  const buttonRef = useRef(null)
  const enterNudge = useEnterNudge(buttonRef)

  return (
    <div role="search" className="mx-auto mb-10 max-w-2xl">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="character-search" className="sr-only">
          Ім'я персонажа
        </label>
        <input
          id="character-search"
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...enterNudge}
          placeholder="Рік, Morty, Сквончі…"
          className="min-w-0 flex-1 rounded-full border-4 border-ink bg-white px-5 py-3 text-lg font-bold shadow-toon outline-none placeholder:text-ink/40 focus-visible:ring-4 focus-visible:ring-sun"
        />
        <button
          ref={buttonRef}
          type="button"
          onClick={onSearch}
          disabled={searching}
          aria-busy={searching}
          className="rounded-full border-4 border-ink bg-portal px-7 py-3 font-display text-2xl leading-none shadow-toon transition duration-200 ease-out hover:-translate-y-1 hover:shadow-toon-lg focus-visible:ring-4 focus-visible:ring-sun focus-visible:outline-none disabled:cursor-wait disabled:opacity-80 disabled:hover:translate-y-0 disabled:hover:shadow-toon motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          {searching ? 'Шукаю…' : 'Шукати'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-3xl border-4 border-ink bg-white px-5 py-3 text-center shadow-toon motion-safe:animate-fade-in"
        >
          <p className="font-extrabold">
            Портал пошуку закашлявся і нічого не відповів. Спробуйте натиснути «Шукати» ще раз.
          </p>
          <p className="mt-1 font-mono text-sm text-ink/50">{error.message || String(error)}</p>
        </div>
      )}
    </div>
  )
}
