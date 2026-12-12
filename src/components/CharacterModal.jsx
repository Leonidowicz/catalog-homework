import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { characterDetails, orUnknown, prefersReducedMotion, statusTone } from '../format.js'
import { CARD_SURFACE, CardFront, FrozenImage } from './CardParts.jsx'
import LeverSwitch, { LEVER_DOWN, LEVER_UP } from './LeverSwitch.jsx'

const OPEN_MS = 600
// Закриття разом близько 0,5 с: ручка йде вниз, потім картка летить назад.
const LEVER_MS = 170
const RETURN_MS = 290
const MAX_SCALE = 1.15
// Відступ від країв екрана, за який збільшена картка не виходить.
const EDGE_GAP = 32
const BACKDROP_OPACITY = 0.85

// Розміри екрана, поки сторінка заблокована: смуги прокрутки немає, тож це вся ширина вікна.
function viewport() {
  return { width: window.innerWidth, height: window.innerHeight }
}

function fitScale({ w, h }) {
  const { width, height } = viewport()
  return Math.min(MAX_SCALE, (width - EDGE_GAP) / w, (height - EDGE_GAP) / h)
}

// Зсув центру картки в сітці від центру екрана: звідти картка вилітає і туди повертається.
function offsetFrom(el) {
  const r = el.getBoundingClientRect()
  const { width, height } = viewport()
  return { dx: r.left + r.width / 2 - width / 2, dy: r.top + r.height / 2 - height / 2 }
}

// Поки вікно відкрите: сторінка не прокручується (без зсуву на ширину смуги прокрутки),
// а #root «інертний» — без наведення, кліків, Tab і без озвучення екранним читачем.
function lockPage() {
  const html = document.documentElement
  const root = document.getElementById('root')
  const scrollbar = window.innerWidth - html.clientWidth
  html.style.overflow = 'hidden'
  if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`
  if (root) root.inert = true
}

function unlockPage() {
  const html = document.documentElement
  html.style.overflow = ''
  html.style.paddingRight = ''
  const root = document.getElementById('root')
  if (root) root.inert = false
}

// Модальне вікно з карткою: вона вилітає зі свого місця в сітці в центр, збільшується і перевертається.
// На звороті — дані персонажа і рубильник, що закриває вікно. imageState — стан фото картки в сітці
// ('pending' | 'loaded' | 'error'), його передає CharacterCard; змінюється, коли фото завантажиться.
export default function CharacterModal({ character, sourceEl, imageSrc, imageState, onClosed }) {
  const titleId = useId()
  const name = orUnknown(character.name)
  const [reduced] = useState(prefersReducedMotion)
  const [size] = useState(() => {
    const r = sourceEl.getBoundingClientRect()
    return { w: r.width, h: r.height }
  })
  const [scale, setScale] = useState(() => fitScale(size))

  const backdropRef = useRef(null)
  const planeRef = useRef(null)
  const flipperRef = useRef(null)
  const leverButtonRef = useRef(null)
  const armRef = useRef(null)
  const animations = useRef([])
  const closing = useRef(false)
  const fallbackTimer = useRef(null)

  function animate(el, keyframes, options) {
    const a = el.animate(keyframes, options)
    animations.current.push(a)
    return a
  }

  // Відкриття: блокування сторінки, політ у центр з переворотом, фокус на рубильник.
  useLayoutEffect(() => {
    lockPage()
    const s = fitScale(size)
    if (!reduced) {
      const { dx, dy } = offsetFrom(sourceEl)
      const timing = { duration: OPEN_MS, easing: 'cubic-bezier(.2,.8,.2,1)' }
      animate(planeRef.current, [{ transform: `translate(${dx}px, ${dy}px) scale(1)` }, { transform: `scale(${s})` }], timing)
      // Переворот плавний з обох кінців: картка злітає лицем і перевертається приблизно на півдорозі.
      animate(flipperRef.current, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], {
        ...timing,
        easing: 'cubic-bezier(.45,0,.25,1)',
      })
      animate(backdropRef.current, [{ opacity: 0 }, { opacity: BACKDROP_OPACITY }], timing)
    }
    leverButtonRef.current?.focus({ preventScroll: true })
    return () => {
      clearTimeout(fallbackTimer.current)
      for (const a of animations.current) a.cancel()
      animations.current = []
      unlockPage()
    }
  }, [sourceEl, size, reduced])

  function close() {
    if (closing.current) return
    closing.current = true
    if (reduced) {
      onClosed()
      return
    }
    const lever = animate(armRef.current, [{ transform: LEVER_UP }, { transform: LEVER_DOWN }], {
      duration: LEVER_MS,
      easing: 'ease-in',
      fill: 'forwards',
    })
    // Запасний вихід: якщо подія кінця анімації так і не прийде, вікно однаково закриється.
    fallbackTimer.current = setTimeout(onClosed, LEVER_MS + RETURN_MS + 500)
    lever.onfinish = () => {
      const { dx, dy } = offsetFrom(sourceEl)
      const timing = { duration: RETURN_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }
      const flight = animate(
        planeRef.current,
        [{ transform: `scale(${scale})` }, { transform: `translate(${dx}px, ${dy}px) scale(1)` }],
        timing,
      )
      animate(flipperRef.current, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)' }], timing)
      animate(backdropRef.current, [{ opacity: BACKDROP_OPACITY }, { opacity: 0 }], timing)
      flight.onfinish = onClosed
    }
  }

  // Esc закриває вікно; Tab лишається на рубильнику — це єдиний активний елемент у вікні.
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeRef.current()
      } else if (e.key === 'Tab') {
        e.preventDefault()
        leverButtonRef.current?.focus()
      }
    }
    function onResize() {
      if (!closing.current) setScale(fitScale(size))
    }
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [size])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-40">
      <div
        ref={backdropRef}
        data-testid="modal-backdrop"
        className="absolute inset-0"
        style={{ background: 'var(--loader-bg)', opacity: BACKDROP_OPACITY }}
        onClick={close}
      />
      <div
        ref={planeRef}
        className="fixed top-1/2 left-1/2 will-change-transform"
        style={{
          width: size.w,
          height: size.h,
          marginLeft: -size.w / 2,
          marginTop: -size.h / 2,
          perspective: '1200px',
          transform: `scale(${scale})`,
        }}
      >
        <div
          ref={flipperRef}
          className="relative size-full transform-3d"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <div className={`${CARD_SURFACE} absolute inset-0 backface-hidden`} aria-hidden="true" inert>
            <CardFront
              character={character}
              image={<FrozenImage src={imageSrc} alt={name} state={imageState} />}
            />
          </div>
          <CardBack character={character} name={name} titleId={titleId} imageSrc={imageSrc} imageState={imageState}>
            <LeverSwitch name={name} onClick={close} buttonRef={leverButtonRef} armRef={armRef} />
          </CardBack>
        </div>
      </div>
    </div>,
    document.body,
  )
}

const BADGE = {
  alive: 'bg-portal',
  dead: 'bg-blood',
  unknown: 'bg-gray-300',
}

// Рядок звороту: підпис і значення в один рядок, а якщо не вміщуються — значення переходить нижче.
function BackField({ label, children }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 border-b-2 border-dashed border-ink/20 py-0.5 leading-snug last:border-b-0 dark:border-cream/20">
      <dt className="text-xs font-bold tracking-wide text-ink/60 uppercase dark:text-cream/70">{label}</dt>
      <dd className="min-w-0 font-extrabold break-words">{children}</dd>
    </div>
  )
}

// Зворот: зверху кругла картинка, ім'я і рубильник, під ними на всю ширину — дані персонажа
// (лише ті, що влазять).
function CardBack({ character, name, titleId, imageSrc, imageState, children }) {
  const details = characterDetails(character)
  const [shown, setShown] = useState(details.length)
  const listRef = useRef(null)

  // Ховаємо рядки з кінця списку, доки решта не влізе на зворот.
  useLayoutEffect(() => {
    const list = listRef.current
    if (list && shown > 0 && list.scrollHeight > list.clientHeight + 1) setShown(shown - 1)
  }, [shown])

  return (
    <div
      className={`${CARD_SURFACE} absolute inset-0 gap-2 p-4 backface-hidden`}
      style={{ transform: 'rotateY(180deg)' }}
    >
      <div className="flex shrink-0 items-center gap-3">
        <div className="size-14 shrink-0 overflow-hidden rounded-full border-4 border-ink bg-gray-200 dark:bg-tea-light">
          {imageState === 'loaded' && (
            <img src={imageSrc} alt="" decoding="sync" className="size-full object-cover" />
          )}
        </div>
        <h2 id={titleId} className="min-w-0 flex-1 font-display text-lg leading-tight break-words sm:text-xl">
          {name}
        </h2>
        {children}
      </div>
      <dl ref={listRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {details.slice(0, shown).map(({ key, label, value }) => (
          <BackField key={key} label={label}>
            {key === 'status' ? (
              <span className="inline-flex items-center gap-2">
                <span
                  className={`size-3 shrink-0 rounded-full border-2 border-ink ${BADGE[statusTone(character.status)]}`}
                  aria-hidden="true"
                />
                {value}
              </span>
            ) : (
              value
            )}
          </BackField>
        ))}
      </dl>
    </div>
  )
}
