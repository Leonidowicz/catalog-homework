# Шрифти

Обидва шрифти поширюються за SIL Open Font License 1.1 (див. `OFL-*.txt`). Файли взято з Google Fonts.

| Файл | Що це |
|---|---|
| `rubik-wet-paint-{cyrillic,latin}.woff2` | Rubik Wet Paint, повні підмножини Google Fonts |
| `nunito-{cyrillic,latin}.woff2` | Nunito (змінний, ваги 400–800), повні підмножини Google Fonts |
| `*-critical-*.woff2` | Крихітні підмножини лише з літер статичних написів (індикатор, заголовок, плашка, помилка, підписи карток) |

Критичні файли потрібні, щоб на повільному інтернеті ці написи одразу були потрібним шрифтом, без стрибка.
**Якщо змінюєте статичні написи, перегенеруйте їх**, інакше нові літери братимуться з повних файлів:

```sh
pip install fonttools brotli
# 1) оновіть DISPLAY_TEXT / BODY_TEXT у scripts/subset-fonts.py
python scripts/subset-fonts.py public/fonts
# 2) скрипт виведе для кожного файлу список символів — перенесіть його в unicode-range
#    відповідного @font-face "... Critical" в index.html
```
