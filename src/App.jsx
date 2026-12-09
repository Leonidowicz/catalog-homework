import { useEffect, useRef, useState } from 'react'
import { fetchCharacters } from './api.js'
import { fadeOutBootLoader, fontsReady, msUntilMinVisible, tvOffBootLoader } from './bootLoader.js'
import CharacterCard from './components/CharacterCard.jsx'
import ErrorMessage from './components/ErrorMessage.jsx'
import NothingFound from './components/NothingFound.jsx'
import SearchBar from './components/SearchBar.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import TvShutdown from './components/TvShutdown.jsx'
import { foundBadge, residentsBadge } from './format.js'
import { normalizeQuery, searchCharacters } from './search.js'

// Пауза в друкуванні, після якої пошуковий запит іде у фоні.
const SEARCH_DEBOUNCE_MS = 400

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

  // Пошук: текст поля, що зараз показано (початкові картки чи результати), очікування й помилка.
  const [query, setQuery] = useState('')
  const [view, setView] = useState({ kind: 'initial' })
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState(null)
  // Нормалізований запит → { promise, controller, settled }: фоновий і «кнопковий» запити спільні.
  const searchCache = useRef(new Map())
  const backgroundKey = useRef(null)
  const awaitedKey = useRef(null)
  const submitId = useRef(0)
  const debounceTimer = useRef(null)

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

  // Повертає вже готовий або ще незавершений запит із кешу, інакше запускає новий.
  function startSearch(key) {
    const cache = searchCache.current
    let entry = cache.get(key)
    if (!entry) {
      const controller = new AbortController()
      entry = { controller, settled: false, promise: searchCharacters(key, controller.signal) }
      const own = entry
      own.promise.then(
        () => {
          own.settled = true
        },
        () => {
          own.settled = true
          // Невдалий запит не кешуємо, щоб наступне натискання пробувало знову.
          if (cache.get(key) === own) cache.delete(key)
        },
      )
      cache.set(key, entry)
    }
    return entry
  }

  // Фоновий запит після паузи в друкуванні. Картки на сторінці при цьому не змінюються.
  useEffect(() => {
    const key = normalizeQuery(query)
    if (status !== 'success' || !key) return
    const timer = setTimeout(() => {
      const prev = backgroundKey.current
      if (prev && prev !== key && prev !== awaitedKey.current) {
        const stale = searchCache.current.get(prev)
        if (stale && !stale.settled) {
          stale.controller.abort()
          searchCache.current.delete(prev)
        }
      }
      startSearch(key)
      backgroundKey.current = key
    }, SEARCH_DEBOUNCE_MS)
    debounceTimer.current = timer
    return () => clearTimeout(timer)
  }, [query, status])

  function handleSearch() {
    clearTimeout(debounceTimer.current)
    const key = normalizeQuery(query)
    const id = ++submitId.current
    setSearchError(null)

    if (!key) {
      awaitedKey.current = null
      setSearching(false)
      setView({ kind: 'initial' })
      return
    }

    awaitedKey.current = key
    setSearching(true)
    startSearch(key)
      .promise.then(({ results, total: found }) => {
        if (id !== submitId.current) return
        setView({ kind: 'results', id, query: query.trim(), characters: results, total: found })
      })
      .catch((err) => {
        if (id !== submitId.current || err?.name === 'AbortError') return
        setSearchError(err)
      })
      .finally(() => {
        if (id !== submitId.current) return
        awaitedKey.current = null
        setSearching(false)
      })
  }

  const shown = view.kind === 'results' ? view.characters : characters
  const badge =
    view.kind === 'results' ? foundBadge(shown.length, view.total) : residentsBadge(characters.length, total)

  return (
    <div className="min-h-screen overflow-hidden bg-black">
      <TvShutdown
        off={status === 'error'}
        fallback={<ErrorMessage error={error} />}
        className="portal-bg min-h-screen"
      >
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <header className="mb-10 text-center">
            {/* Заголовок по центру сторінки, вікно-перемикач праворуч від нього; на телефоні вікно над заголовком */}
            <div className="flex flex-col-reverse items-center gap-4 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-6">
              <h1 className="toon-text toon-glow font-display text-5xl leading-tight text-portal-glow sm:col-start-2 dark:text-felt-title sm:text-7xl">
                Каталог персонажів
              </h1>
              <div className="sm:col-start-3 sm:justify-self-start">
                <ThemeToggle />
              </div>
            </div>
            <p className="mt-3 inline-block rounded-full border-4 border-ink bg-sun px-5 py-1 text-lg font-extrabold shadow-toon dark:bg-tea dark:text-cream">
              Рік і Морті
              {status === 'success' && ` · ${badge}`}
            </p>
          </header>

          {status === 'success' && (
            <div aria-hidden={!revealed} className={revealed ? '' : 'invisible'}>
              <SearchBar
                value={query}
                onChange={setQuery}
                onSearch={handleSearch}
                searching={searching}
                error={searchError}
              />

              {view.kind === 'results' && shown.length === 0 ? (
                <NothingFound key={view.id} query={view.query} total={total} />
              ) : (
                <section
                  key={view.kind === 'results' ? view.id : 'initial'}
                  aria-busy={searching}
                  className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                >
                  {shown.map((c, i) => (
                    <CharacterCard key={c.id} character={c} index={i} animate={revealed} />
                  ))}
                </section>
              )}
            </div>
          )}
        </main>
      </TvShutdown>
    </div>
  )
}
