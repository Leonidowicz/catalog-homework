const API_URL = 'https://rickandmortyapi.com/api/character'
// Якщо сервер не відповів за цей час, вважаємо запит невдалим, а не чекаємо вічно.
export const REQUEST_TIMEOUT_MS = 15000

export async function fetchCharacters() {
  let res
  try {
    res = await fetch(API_URL, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  } catch (err) {
    if (err?.name === 'TimeoutError') {
      throw new Error(`TimeoutError: сервер не відповів за ${REQUEST_TIMEOUT_MS / 1000} с`, { cause: err })
    }
    throw err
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
