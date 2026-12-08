import { useEffect, useState } from 'react'
import { fetchCharacters } from './api.js'
import { fadeOutBootLoader, fontsReady, msUntilMinVisible, tvOffBootLoader } from './bootLoader.js'
import CharacterCard from './components/CharacterCard.jsx'
import ErrorMessage from './components/ErrorMessage.jsx'
import TvShutdown from './components/TvShutdown.jsx'
import { residentsBadge } from './format.js'

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export default function App() {
  // 'loading' | 'success' | 'error'
  const [status, setStatus] = useState('loading')
  const [characters, setCharacters] = useState([])
  const [total, setTotal] = useState(null)
  const [error, setError] = useState(null)
  // Спіраль зникла, картки можна показувати.
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    let ignore = false
    // Індикатор не зникає (і помилка не показується), доки не минуло 1,5 с
    // і не завантажились шрифти (очікування шрифтів обмежене 3 с в index.html).
    const minVisible = Promise.all([wait(msUntilMinVisible()), fontsReady()])

    fetchCharacters()
      .then(({ results, total }) => {
        if (ignore) return
        // Картки рендеряться одразу під спіраллю, тож картинки вантажаться у фоні.
        setCharacters(results)
        setTotal(total)
        setStatus('success')
        return minVisible.then(() => {
          if (!ignore) fadeOutBootLoader(() => setRevealed(true))
        })
      })
      .catch((err) => {
        if (ignore) return
        return minVisible.then(() => {
          if (ignore) return
          setError(err)
          setStatus('error')
          tvOffBootLoader()
        })
      })

    return () => {
      ignore = true
    }
  }, [])

  return (
    <div className="min-h-screen overflow-hidden bg-black">
      <TvShutdown
        off={status === 'error'}
        fallback={<ErrorMessage error={error} />}
        className="portal-bg min-h-screen"
      >
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <header className="mb-10 text-center">
            <h1 className="toon-text font-display text-5xl leading-tight text-portal-glow sm:text-7xl">
              Каталог персонажів
            </h1>
            <p className="mt-3 inline-block rounded-full border-4 border-ink bg-sun px-5 py-1 text-lg font-extrabold shadow-toon">
              Рік і Морті
              {status === 'success' && ` · ${residentsBadge(characters.length, total)}`}
            </p>
          </header>

          {status === 'success' && (
            <section
              aria-hidden={!revealed}
              className={`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
                revealed ? '' : 'invisible'
              }`}
            >
              {characters.map((c, i) => (
                <CharacterCard key={c.id} character={c} index={i} animate={revealed} />
              ))}
            </section>
          )}
        </main>
      </TvShutdown>
    </div>
  )
}
