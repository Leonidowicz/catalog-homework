import sys, os
from fontTools.ttLib import TTFont
from fontTools import subset

fonts_dir = sys.argv[1]

# Статичні написи, які мають бути мультяшним шрифтом без стрибка (індикатор, заголовок, помилка).
DISPLAY_TEXT = "Завантаження… Каталог персонажів Ой! Портал до бази персонажів не відкрився."
# Статичні написи шрифтом Nunito: жарт про помилку, плашка під заголовком, підписи й значення на картках.
BODY_TEXT = (
    "Схоже, хтось у сусідньому вимірі висмикнув шнур із розетки. Ми вже відправили туди "
    "найхоробрішого стажера з подовжувачем. Рік і Морті · 20 мешканців мультивсесвіту "
    "Статус Вид Стать Планета походження Живий Мертвий невідомо Чоловіча Жіноча Безстатевий "
    "Зображення: невідомо 0123456789 "
    # Підписи полів на картці стилізовані CSS-класом uppercase, тож потрібні й великі літери.
    "СТАТУС ВИД СТАТЬ ПЛАНЕТА ПОХОДЖЕННЯ"
)

def build(family_slug, text, out_slug):
    chars = sorted(set(text))
    result = []
    for part in ("cyrillic", "latin"):
        src = os.path.join(fonts_dir, f"{family_slug}-{part}.woff2")
        cmap = TTFont(src).getBestCmap()
        mine = [c for c in chars if ord(c) in cmap]
        chars = [c for c in chars if ord(c) not in cmap]
        if not mine:
            continue
        out = os.path.join(fonts_dir, f"{out_slug}-{part}.woff2")
        opts = subset.Options()
        opts.flavor = "woff2"
        opts.layout_features = ["*"]
        opts.name_IDs = ["*"]
        opts.notdef_outline = True
        font = subset.load_font(src, opts)
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=[ord(c) for c in mine])
        sub.subset(font)
        subset.save_font(font, out, opts)
        ur = ", ".join(f"U+{ord(c):04X}" for c in mine)
        result.append((part, os.path.getsize(out), ur))
    if chars:
        print("MISSING", family_slug, chars)
    return result

for fam, text, out in (("rubik-wet-paint", DISPLAY_TEXT, "rubik-wet-paint-critical"),
                       ("nunito", BODY_TEXT, "nunito-critical")):
    for part, size, ur in build(fam, text, out):
        print(f"{out}-{part}.woff2\t{size}\t{ur}")
