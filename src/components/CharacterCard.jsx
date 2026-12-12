import { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { orUnknown } from '../format.js'
import { CARD_SURFACE, CardFront, LiveImage } from './CardParts.jsx'
import CharacterModal from './CharacterModal.jsx'

function retryUrl(src) {
  return `${src}${src.includes('?') ? '&' : '?'}retry=1`
}

// Стан фото в сітці → стан копії у вікні: поки фото вантажиться або чекає повторної спроби — заглушка.
const FROZEN_STATE = { loading: 'pending', 'waiting-retry': 'pending', loaded: 'loaded', error: 'error' }

// Картка в сітці. Ім'я — кнопка, що «розтягнута» на всю картку: клік будь-де на картці, Enter або пробіл
// відкривають модальне вікно. Поки вікно відкрите, картка в сітці невидима: на її місці порожньо.
export default function CharacterCard({ character, index = 0, animate = true }) {
  const buttonRef = useRef(null)
  // Стан фото живе тут, а не в LiveImage: вікно отримує його пропом і підхоплює фото, щойно воно завантажиться.
  const [imageState, setImageState] = useState(character.image ? 'loading' : 'error')
  // Повторна спроба йде з іншою адресою (?retry=1), щоб браузер справді завантажив фото знову.
  // Цю саму адресу отримує вікно — тоді фото береться з кешу, без нового запиту.
  const [retried, setRetried] = useState(false)
  const imageSrc = character.image && retried ? retryUrl(character.image) : character.image
  const retry = useCallback(() => {
    setRetried(true)
    setImageState('loading')
  }, [])
  // Елемент картки, з якого вилетіла картка у вікні; null — вікно закрите.
  const [source, setSource] = useState(null)
  const name = orUnknown(character.name)

  function close() {
    // Синхронно: вікно прибирається, картка знову видима, і лише тоді на неї можна повернути фокус.
    flushSync(() => setSource(null))
    buttonRef.current?.focus({ preventScroll: true })
  }

  return (
    <article
      data-testid="character-card"
      style={animate ? { animationDelay: `${index * 40}ms` } : undefined}
      className={`${CARD_SURFACE} relative cursor-pointer transition duration-200 ease-out hover:-translate-y-2 hover:shadow-toon-lg has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sun motion-reduce:transition-none ${
        animate ? 'motion-safe:animate-fade-in-up' : ''
      } ${source ? 'invisible' : ''}`}
    >
      <CardFront
        character={character}
        image={
          <LiveImage
            src={imageSrc}
            alt={name}
            state={imageState}
            onStateChange={setImageState}
            canRetry={!retried}
            onRetry={retry}
          />
        }
        renderName={(text) => (
          <button
            ref={buttonRef}
            type="button"
            aria-haspopup="dialog"
            onClick={(e) => setSource(e.currentTarget.closest('article'))}
            className="cursor-pointer text-left focus:outline-none after:absolute after:inset-0 after:rounded-3xl"
          >
            {text}
          </button>
        )}
      />
      {source && (
        <CharacterModal
          character={character}
          sourceEl={source}
          imageSrc={imageSrc}
          imageState={FROZEN_STATE[imageState]}
          onClosed={close}
        />
      )}
    </article>
  )
}
