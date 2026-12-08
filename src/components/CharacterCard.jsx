import { useState } from 'react'
import { formatGender, formatStatus, orUnknown, statusTone } from '../format.js'

const BADGE = {
  alive: 'bg-portal',
  dead: 'bg-blood',
  unknown: 'bg-gray-300',
}

function Field({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b-2 border-dashed border-ink/20 py-1.5 last:border-b-0">
      <dt className="text-sm font-bold uppercase tracking-wide text-ink/60">{label}</dt>
      <dd className="text-right font-extrabold">{children}</dd>
    </div>
  )
}

function CardImage({ src, alt }) {
  // 'loading' | 'loaded' | 'error'
  const [state, setState] = useState(src ? 'loading' : 'error')

  return (
    <div className="relative aspect-square w-full overflow-hidden border-b-4 border-ink bg-gray-200">
      {state === 'loading' && (
        <div data-testid="image-skeleton" className="absolute inset-0 animate-pulse bg-gray-300" aria-hidden="true" />
      )}
      {state === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center font-bold text-ink/60">
          Зображення: невідомо
        </div>
      )}
      {src && state !== 'error' && (
        <img
          // Якщо картинка вже в кеші, onLoad міг спрацювати до гідрації обробника.
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0) setState('loaded')
          }}
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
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
      className={`flex flex-col overflow-hidden rounded-3xl border-4 border-ink bg-white shadow-toon transition duration-200 ease-out hover:-translate-y-2 hover:shadow-toon-lg motion-reduce:transition-none ${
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
