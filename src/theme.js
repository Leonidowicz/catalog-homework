// Тема сторінки: атрибут data-theme="dark" на <html>. Збережену тему вмикає ще скрипт у index.html,
// до стилів і React, тому застосунок лише читає її з DOM.
const STORAGE_KEY = 'theme'

export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

// Лише вмикає тему на сторінці, нічого не записуючи.
function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'dark') root.dataset.theme = 'dark'
  else delete root.dataset.theme
}

export function setTheme(theme) {
  applyTheme(theme)
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // localStorage заблоковано (приватний режим, налаштування браузера): тема діє до перезавантаження.
  }
}

// Тему змінили в іншій вкладці сайту: подія storage приходить у всі інші вкладки того самого сайту.
// key === null — сховище очистили повністю, тоді тема світла, як при першому відкритті.
// Повертає функцію відписки.
export function onThemeChangedElsewhere(callback) {
  function handle(e) {
    if (e.key !== STORAGE_KEY && e.key !== null) return
    const theme = e.key === STORAGE_KEY && e.newValue === 'dark' ? 'dark' : 'light'
    applyTheme(theme)
    callback(theme)
  }
  window.addEventListener('storage', handle)
  return () => window.removeEventListener('storage', handle)
}
