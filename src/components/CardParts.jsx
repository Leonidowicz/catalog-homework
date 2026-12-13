import { useEffect } from 'react'
import { formatStatus, orUnknown, statusTone } from '../format.js'

// Спільні частини картки: у сітці (CharacterCard) і на обох сторонах картки в модальному вікні (CharacterModal).

// Якщо картинка не завантажилась, через стільки мілісекунд пробуємо ще раз (один раз):
// сервер після відмови через ліміт запитів (429) ще близько 20 с нічого не віддає.
const IMAGE_RETRY_DELAY_MS = 20000

// Вигляд картки (обводка, кути, тінь, кольори тем).
export const CARD_SURFACE =
  'flex flex-col overflow-hidden rounded-3xl border-4 border-ink bg-white shadow-toon dark:bg-tea dark:text-cream'

function ImageBox({ children }) {
  return (
    <div className="relative aspect-square w-full overflow-hidden border-b-4 border-ink bg-gray-200 dark:bg-tea-light">
      {children}
    </div>
  )
}

function Skeleton() {
  return (
    <div data-testid="image-skeleton" className="absolute inset-0 animate-pulse bg-gray-300 dark:bg-tea-skeleton" aria-hidden="true" />
  )
}

function NoImage() {
  return (
    <div className="absolute inset-0 flex items-center justify-center font-bold text-ink/60 dark:text-cream/70">
      Тут мало би бути зображення
    </div>
  )
}

// Картинка картки в сітці: вантажить фото, після збою один раз повторює спробу (onRetry).
// Стан і адресу фото тримає CharacterCard, щоб передавати їх у вікно:
// state — 'loading' | 'waiting-retry' | 'loaded' | 'error'; src — адреса поточної спроби.
export function LiveImage({ src, alt, state, onStateChange, canRetry, onRetry }) {
  useEffect(() => {
    if (state !== 'waiting-retry') return
    const timer = setTimeout(onRetry, IMAGE_RETRY_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state, onRetry])

  return (
    <ImageBox>
      {(state === 'loading' || state === 'waiting-retry') && <Skeleton />}
      {state === 'error' && <NoImage />}
      {src && (state === 'loading' || state === 'loaded') && (
        <img
          key={src}
          // Якщо картинка вже в кеші, onLoad міг спрацювати до гідрації обробника.
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0) onStateChange('loaded')
          }}
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => onStateChange('loaded')}
          onError={() => onStateChange(canRetry ? 'waiting-retry' : 'error')}
          className={`size-full object-cover transition-opacity duration-300 ${
            state === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </ImageBox>
  )
}

// Картинка картки-копії у вікні. Сама не вантажить (кожна картинка — запит до сервера API),
// а показує стан картинки в сітці: 'pending' | 'loaded' | 'error'. Коли фото в сітці
// завантажиться, стан зміниться і тут з'явиться те саме фото з кешу браузера. src має бути
// саме тією адресою, яку завантажила сітка (з ?retry=1 після повторної спроби), інакше буде новий запит.
export function FrozenImage({ src, alt, state }) {
  return (
    <ImageBox>
      {state === 'pending' && <Skeleton />}
      {state === 'error' && <NoImage />}
      {state === 'loaded' && <img src={src} alt={alt} decoding="sync" className="size-full object-cover" />}
    </ImageBox>
  )
}

// Кольори крапки статусу.
const BADGE = {
  alive: 'bg-portal',
  dead: 'bg-blood',
  unknown: 'bg-gray-300',
}

// Рядок лицьового боку: підпис ліворуч, значення праворуч.
function Field({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b-2 border-dashed border-ink/20 py-1.5 dark:border-cream/20 last:border-b-0">
      <dt className="text-sm font-bold uppercase tracking-wide text-ink/60 dark:text-cream/70">{label}</dt>
      <dd className="text-right font-extrabold">{children}</dd>
    </div>
  )
}

// Лицьова сторона: фото, ім'я, статус і вид; додаткові дані — на звороті у вікні.
// image — LiveImage (у сітці) або FrozenImage (у вікні); renderName дає змогу зробити ім'я кнопкою.
export function CardFront({ character, image, renderName }) {
  const name = orUnknown(character.name)

  return (
    <>
      {image}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h2 className="font-display text-2xl leading-tight">{renderName ? renderName(name) : name}</h2>
        <dl className="flex flex-col">
          <Field label="Статус">
            <span className="inline-flex items-center gap-2">
              <span
                className={`size-3 rounded-full border-2 border-ink ${BADGE[statusTone(character.status)]}`}
                aria-hidden="true"
              />
              {formatStatus(character.status)}
            </span>
          </Field>
          <Field label="Вид">{orUnknown(character.species)}</Field>
        </dl>
      </div>
    </>
  )
}
