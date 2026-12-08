// Керує спіраллю з index.html, яка з'являється ще до завантаження React.
import { prefersReducedMotion } from './format.js'

export const MIN_VISIBLE_MS = 1500
const FADE_MS = 300
const TV_OFF_MS = 900 // тривалість анімації tv-off в index.css

function el() {
  return document.getElementById('boot-loader')
}

// Скільки ще треба чекати, щоб спіраль була видна щонайменше MIN_VISIBLE_MS
// від відкриття сторінки (performance.now() рахує від початку навігації).
export function msUntilMinVisible() {
  return Math.max(0, MIN_VISIBLE_MS - performance.now())
}

// Проміс із index.html: шрифти завантажились або минуло 3 с від відкриття сторінки.
export function fontsReady() {
  return window.__fontsReady ?? Promise.resolve('unknown')
}

// Плавно (0,3 с) прибирає спіраль і викликає onDone, коли її вже немає.
export function fadeOutBootLoader(onDone) {
  const node = el()
  if (!node) return onDone?.()
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    node.remove()
    onDone?.()
  }
  node.addEventListener('transitionend', finish, { once: true })
  setTimeout(finish, FADE_MS + 150) // запасний варіант, якщо transitionend не прийде
  node.classList.add('is-hiding')
}

// При помилці спіраль «вимикається» разом зі сторінкою, як телевізор.
export function tvOffBootLoader() {
  const node = el()
  if (!node) return
  // Зменшення анімацій: без стискання і яскравого спалаху — прибираємо одразу,
  // так само як TvShutdown одразу показує повідомлення про помилку.
  if (prefersReducedMotion()) {
    node.remove()
    return
  }
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    node.remove()
  }
  node.addEventListener('animationend', finish, { once: true })
  // Запасний варіант, якщо animationend не прийде (анімації вимкнені розширенням тощо):
  // інакше спіраль назавжди закрила б повідомлення про помилку.
  setTimeout(finish, TV_OFF_MS + 150)
  node.classList.add('animate-tv-off')
}
