import { fetchCharacters } from './api.js'

const CYRILLIC = /[Ѐ-ӿ]/
// Для імен не зі словника — щонайбільше стільки варіантів (кожен варіант — окремі запити до сервера).
const MAX_VARIANTS = 4

// Популярні імена українською → як вони написані в API.
// Слово зі словника дає лише свій варіант, тож «Рік» шукається рівно як «rick».
const DICTIONARY = {
  рік: 'rick',
  морті: 'morty',
  саммер: 'summer',
  самер: 'summer',
  бет: 'beth',
  джеррі: 'jerry',
  джері: 'jerry',
  санчез: 'sanchez',
  санчес: 'sanchez',
  сміт: 'smith',
  хантер: 'hunter',
  гарі: 'harry',
  птахолюд: 'birdperson',
  бердперсон: 'birdperson',
  сквончі: 'squanchy',
  юніті: 'unity',
  пупібатхол: 'poopybutthole',
  містер: 'mr.',
  місіс: 'mrs.',
  міссіс: 'mrs.',
  місікс: 'meeseeks',
  тамі: 'tammy',
  теммі: 'tammy',
  таммі: 'tammy',
  абрадолф: 'abradolf',
  лінклер: 'lincler',
  кромбопулос: 'krombopulos',
  майкл: 'michael',
  джессіка: 'jessica',
  ґірхед: 'gearhead',
  гірхед: 'gearhead',
  евіл: 'evil',
  злий: 'evil',
  президент: 'president',
  ноб: 'noob',
  нуб: 'noob',
}

// Базова транслітерація; перший варіант — основний, решта — типові англійські написання.
const LETTERS = {
  а: ['a'], б: ['b'], в: ['v'], г: ['h', 'g'], ґ: ['g'], д: ['d'], е: ['e'], є: ['ye'],
  ж: ['zh', 'j'], з: ['z'], и: ['y'], і: ['i'], ї: ['yi'], й: ['y'], к: ['k'], л: ['l'],
  м: ['m'], н: ['n'], о: ['o'], п: ['p'], р: ['r'], с: ['s'], т: ['t'], у: ['u'],
  ф: ['f'], х: ['kh', 'h'], ц: ['ts'], ч: ['ch'], ш: ['sh'], щ: ['shch'], ь: [''],
  "'": [''], ю: ['yu'], я: ['ya'], ы: ['y'], э: ['e'], ъ: [''],
}
const VOWELS = 'аеєиіїоуюя'

function normalizeWord(word) {
  return word.replace(/[ʼ’`]/g, "'").replace(/ё/g, 'е')
}

// Варіанти написання одного кириличного слова латиницею.
function wordVariants(word) {
  const w = normalizeWord(word)
  // Object.hasOwn: слова на кшталт «constructor» не повинні знаходити вбудовані властивості об'єкта.
  if (Object.hasOwn(DICTIONARY, w)) return [DICTIONARY[w]]
  if (!CYRILLIC.test(w)) return [w]

  const segments = []
  for (let i = 0; i < w.length; i++) {
    const ch = w[i]
    const isLast = i === w.length - 1
    if (ch === 'д' && w[i + 1] === 'ж') {
      segments.push(['dzh', 'j'])
      i++
    } else if (ch === 'к' && isLast && VOWELS.includes(w[i - 1])) {
      segments.push(['k', 'ck'])
    } else if ((ch === 'і' || ch === 'и') && isLast && i > 0) {
      segments.push([LETTERS[ch][0], ch === 'і' ? 'y' : 'i', 'ie'])
    } else {
      segments.push(LETTERS[ch] ?? [ch])
    }
  }
  return product(segments, '')
}

// Декартів добуток із обмеженням кількості; основний варіант завжди перший.
function product(parts, sep) {
  let acc = ['']
  parts.forEach((options, idx) => {
    const next = []
    for (const prefix of acc) {
      for (const opt of options) {
        next.push(idx === 0 ? opt : prefix + sep + opt)
        if (next.length >= MAX_VARIANTS) break
      }
      if (next.length >= MAX_VARIANTS) break
    }
    acc = [...new Set(next)]
  })
  return acc
}

export function normalizeQuery(input) {
  return String(input ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}

// «Рік» → ['rick']; «Санчез» → ['sanchez']; «Кролик» → ['krolyk', 'krolyck']; «rick» → ['rick'].
// «ь» транслітерується в порожній рядок: такий варіант відкидаємо, інакше запит без імені
// повернув би весь каталог.
export function toQueryVariants(input) {
  const q = normalizeQuery(input)
  if (!q) return []
  if (!CYRILLIC.test(q)) return [q]
  const variants = product(q.split(' ').map(wordVariants), ' ').map(normalizeQuery).filter(Boolean)
  return [...new Set(variants)]
}

// Скільки знайдених персонажів показувати (одна сторінка API).
export const SEARCH_LIMIT = 20

// Перші 20 персонажів, чиє ім'я містить запит (або один із його латинських варіантів),
// і загальна кількість знайдених за даними API.
export async function searchCharacters(input, signal) {
  const variants = toQueryVariants(input)
  const settled = await Promise.allSettled(variants.map((name) => fetchCharacters({ name, signal })))
  const responses = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value)
  // Помилка — лише коли не вдався жоден варіант; якщо щось знайшлось, показуємо це.
  if (variants.length && !responses.length) throw settled[0].reason

  const byId = new Map()
  for (const c of responses.flatMap((p) => p.results)) byId.set(c.id, c)
  const merged = [...byId.values()]
  // Варіанти часто перетинаються («meri» містить усіх, хто знайдеться за «merie»), тож суму не беремо:
  // найбільша кількість серед варіантів може трохи занижувати, але не завищує.
  const largest = Math.max(0, ...responses.map((p) => p.total ?? p.results.length))
  return {
    results: merged.sort((a, b) => a.id - b.id).slice(0, SEARCH_LIMIT),
    total: Math.max(largest, merged.length),
  }
}
