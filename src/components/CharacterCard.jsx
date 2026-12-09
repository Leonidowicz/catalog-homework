import { useEffect, useState } from 'react'
import { formatGender, formatStatus, orUnknown, statusTone } from '../format.js'

const BADGE = {
  alive: 'bg-portal',
  dead: 'bg-blood',
  unknown: 'bg-gray-300',
}

function Field({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b-2 border-dashed border-ink/20 py-1.5 dark:border-cream/20 last:border-b-0">
      <dt className="text-sm font-bold uppercase tracking-wide text-ink/60 dark:text-cream/70">{label}</dt>
      <dd className="text-right font-extrabold">{children}</dd>
    </div>
  )
}

// Якщо картинка не завантажилась, через стільки мілісекунд пробуємо ще раз (один раз):
// сервер після відмови через ліміт запитів (429) ще близько 20 с нічого не віддає.
const IMAGE_RETRY_DELAY_MS = 20000

function retryUrl(src) {
  return `${src}${src.includes('?') ? '&' : '?'}retry=1`
}

function CardImage({ src, alt }) {
  // 'loading' | 'waiting-retry' | 'loaded' | 'error'
  const [state, setState] = useState(src ? 'loading' : 'error')
  // 0 — перша спроба, 1 — повторна. Новий URL змушує браузер справді завантажити картинку знову.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (state !== 'waiting-retry') return
    const timer = setTimeout(() => {
      setAttempt(1)
      setState('loading')
    }, IMAGE_RETRY_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state])

  return (
    <div className="relative aspect-square w-full overflow-hidden border-b-4 border-ink bg-gray-200 dark:bg-tea-light">
      {(state === 'loading' || state === 'waiting-retry') && (
        <div data-testid="image-skeleton" className="absolute inset-0 animate-pulse bg-gray-300 dark:bg-tea-skeleton" aria-hidden="true" />
      )}
      {state === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center font-bold text-ink/60 dark:text-cream/70">
          Тут мало би бути зображення
        </div>
      )}
      {src && (state === 'loading' || state === 'loaded') && (
        <img
          key={attempt}
          // Якщо картинка вже в кеші, onLoad міг спрацювати до гідрації обробника.
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0) setState('loaded')
          }}
          src={attempt ? retryUrl(src) : src}
          alt={alt}
          decoding="async"
          onLoad={() => setState('loaded')}
          onError={() => setState(attempt ? 'error' : 'waiting-retry')}
          className={`size-full object-cover transition-opacity duration-300 ${
            state === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  )
}

export default function CharacterCard({ character, index = 0, animate = true }) {
  const name = orUnknown(character.name)
  const tone = statusTone(character.status)

  return (
    <article
      data-testid="character-card"
      style={animate ? { animationDelay: `${index * 40}ms` } : undefined}
      className={`flex flex-col overflow-hidden rounded-3xl border-4 border-ink bg-white shadow-toon transition dark:bg-tea dark:text-cream duration-200 ease-out hover:-translate-y-2 hover:shadow-toon-lg motion-reduce:transition-none ${
        animate ? 'motion-safe:animate-fade-in-up' : ''
      }`}
    >
      <CardImage src={character.image} alt={name} />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h2 className="font-display text-2xl leading-tight">{name}</h2>
        <dl className="flex flex-col">
          <Field label="Статус">
            <span className="inline-flex items-center gap-2">
              <span className={`size-3 rounded-full border-2 border-ink ${BADGE[tone]}`} aria-hidden="true" />
              {formatStatus(character.status)}
            </span>
          </Field>
          <Field label="Вид">{orUnknown(character.species)}</Field>
          <Field label="Стать">{formatGender(character.gender)}</Field>
          <Field label="Планета походження">{orUnknown(character.origin?.name)}</Field>
        </dl>
      </div>
    </article>
  )
}
