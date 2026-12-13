export const UNKNOWN = 'невідомо'

// Чи є в полі справжні дані: null, undefined, порожній рядок і unknown (будь-яким регістром) — даних немає.
export function hasValue(value) {
  if (value == null) return false
  const text = String(value).trim()
  return text !== '' && text.toLowerCase() !== 'unknown'
}

export function orUnknown(value) {
  return hasValue(value) ? String(value).trim() : UNKNOWN
}

const STATUS = { alive: 'Живий', dead: 'Мертвий' }
const GENDER = { male: 'Чоловіча', female: 'Жіноча', genderless: 'Безстатевий' }

// Відоме значення API — українською, незнайоме — як є.
function translate(dictionary, value) {
  const text = String(value).trim()
  return dictionary[text.toLowerCase()] ?? text
}

// Статус для лицьового боку: «Живий», «Мертвий», а без даних — «невідомо».
export function formatStatus(status) {
  return hasValue(status) ? translate(STATUS, status) : UNKNOWN
}

// Рядки звороту картки за пріоритетом (на лицьовому боці фото, ім'я, статус і вид). Поля без даних
// пропускаються, «невідомо» на звороті не буває. Якщо рядки не влазять, зворот ховає останні.
export function characterDetails(character) {
  const rows = [
    { key: 'gender', label: 'Стать', value: character?.gender, dictionary: GENDER },
    { key: 'origin', label: 'Планета походження', value: character?.origin?.name },
    { key: 'location', label: 'Де зараз', value: character?.location?.name },
    { key: 'type', label: 'Підвид', value: character?.type },
  ]
  return rows
    .filter(({ value }) => hasValue(value))
    .map(({ key, label, value, dictionary }) => ({
      key,
      label,
      value: dictionary ? translate(dictionary, value) : String(value).trim(),
    }))
}

export function statusTone(status) {
  const key = String(status ?? '').toLowerCase()
  if (key === 'alive') return 'alive'
  if (key === 'dead') return 'dead'
  return 'unknown'
}

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

// Українська множина: 1 мешканець, 2–4 мешканці, 5–20 мешканців, 21 мешканець…
export function pluralResidents(n) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'мешканець'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'мешканці'
  return 'мешканців'
}

// Родовий відмінок після «з»: «з 821 мешканця», «з 826 мешканців», «з 822 мешканців».
export function residentsGenitive(n) {
  return n % 10 === 1 && n % 100 !== 11 ? 'мешканця' : 'мешканців'
}

// Текст плашки для результатів пошуку: «Знайдено 20 з 107 мешканців мультивсесвіту»;
// якщо показано всіх знайдених — «Знайдено: 2 мешканці мультивсесвіту».
export function foundBadge(shown, total) {
  if (Number.isFinite(total) && total > shown) {
    return `Знайдено ${shown} з ${total} ${residentsGenitive(total)} мультивсесвіту`
  }
  return `Знайдено: ${shown} ${pluralResidents(shown)} мультивсесвіту`
}

// Текст плашки: «20 з 826 мешканців мультивсесвіту»; без загального числа — «20 мешканців мультивсесвіту».
export function residentsBadge(shown, total) {
  if (Number.isFinite(total)) return `${shown} з ${total} ${residentsGenitive(total)} мультивсесвіту`
  return `${shown} ${pluralResidents(shown)} мультивсесвіту`
}
