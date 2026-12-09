const API_URL = 'https://rickandmortyapi.com/api/character'
// Якщо сервер не відповів за цей час, вважаємо запит невдалим, а не чекаємо вічно.
export const REQUEST_TIMEOUT_MS = 15000

// Без аргументів — перша сторінка всіх персонажів; з name — перша сторінка пошуку за іменем
// (підрядок, без регістру).
export async function fetchCharacters({ name, signal } = {}) {
  const url = name ? `${API_URL}/?${new URLSearchParams({ name })}` : API_URL
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  let res
  try {
    res = await fetch(url, { signal: signal ? AbortSignal.any([timeout, signal]) : timeout })
  } catch (err) {
    if (err?.name === 'TimeoutError') {
      throw new Error(`TimeoutError: сервер не відповів за ${REQUEST_TIMEOUT_MS / 1000} с`, { cause: err })
    }
    throw err
  }
  // Так API відповідає на пошук, який нічого не знайшов: 404 {"error":"There is nothing here"}.
  if (name && res.status === 404) {
    return { results: [], total: 0 }
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  const data = await res.json()
  return {
    results: data.results ?? [],
    // Загальна кількість персонажів у API (усі сторінки), напр. 826.
    total: data.info?.count ?? null,
  }
}
