// Проріз (у координатах viewBox 0 0 100 130) і ручка, що ходить по ньому прямо вгору-вниз,
// як важіль газу на човні.
const SLOT = { x: 43, y: 30, width: 14, height: 72 }
const GRIP = { width: 46, height: 16 }
// Центр ручки: вгорі — біля «Відкрити», внизу — біля «Закрити».
const GRIP_TOP_Y = 42
const GRIP_BOTTOM_Y = 90

// Положення ручки: зсув згори вниз уздовж прорізу, без обертання.
export const LEVER_UP = 'translateY(0px)'
export const LEVER_DOWN = `translateY(${GRIP_BOTTOM_Y - GRIP_TOP_Y}px)`

// Мультяшний рубильник на звороті картки, у стилі вікна-перемикача теми: товсті чорні обводки.
// Поки вікно відкрите, ручка вгорі. Рух ручки вниз анімує CharacterModal через armRef.
export default function LeverSwitch({ name, onClick, buttonRef, armRef }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={`Закрити картку персонажа ${name}`}
      title="Закрити"
      onClick={onClick}
      className="shrink-0 cursor-pointer rounded-2xl transition duration-200 ease-out hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-sun focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <svg viewBox="0 0 100 130" aria-hidden="true" className="block h-24 w-auto drop-shadow-[4px_4px_0_var(--color-ink)]">
        {/* Табличка */}
        <rect x="8" y="4" width="84" height="122" rx="14" strokeWidth="5" className="fill-white stroke-ink dark:fill-cream" />
        <text x="50" y="22" textAnchor="middle" fontSize="14" className="fill-ink font-display">
          Відкрити
        </text>
        <text x="50" y="119" textAnchor="middle" fontSize="14" className="fill-ink font-display">
          Закрити
        </text>

        {/* Вертикальний проріз */}
        <rect {...SLOT} rx={SLOT.width / 2} className="fill-ink" />

        {/* Ручка: їде по прорізу прямо згори вниз */}
        <g ref={armRef} style={{ transform: LEVER_UP }}>
          <rect
            x={50 - GRIP.width / 2}
            y={GRIP_TOP_Y - GRIP.height / 2}
            width={GRIP.width}
            height={GRIP.height}
            rx={GRIP.height / 2}
            strokeWidth="3.5"
            className="fill-pink stroke-ink"
          />
          <rect
            x={50 - GRIP.width / 2 + 6}
            y={GRIP_TOP_Y - GRIP.height / 2 + 3.5}
            width={GRIP.width / 2 - 6}
            height="3"
            rx="1.5"
            className="fill-white"
          />
        </g>
      </svg>
    </button>
  )
}
