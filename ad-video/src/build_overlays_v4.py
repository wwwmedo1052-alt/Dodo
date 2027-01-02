"""Build v4 overlays: local Arabic captions, exact-logo badge and finale.

The generated scene video contains no text. All Arabic text, the WhatsApp
number and the menu URL are drawn locally with El Messiri / Tajawal so they
cannot be distorted by a video model. The attached logo artwork is used
as-is (circle crop + gold ring only) in the small badge and the finale.
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

W, H = 1080, 1920
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(BASE, "assets")
O = os.path.join(BASE, "build", "overlays-v4")
os.makedirs(O, exist_ok=True)

GREEN = (4, 48, 33)
GREEN2 = (7, 82, 55)
GOLD = (216, 169, 78)
GOLD_LIGHT = (240, 205, 128)
CREAM = (255, 248, 232)
WHITE = (255, 255, 255)
FONT_DIR = os.path.join(A, "fonts")


def display(size):
    f = ImageFont.truetype(os.path.join(FONT_DIR, "ElMessiri[wght].ttf"), size)
    try:
        f.set_variation_by_axes([700])
    except Exception:
        pass
    return f


def body(size, bold=True):
    name = "Tajawal-ExtraBold.ttf" if bold else "Tajawal-Regular.ttf"
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)


def body_b(size):
    return ImageFont.truetype(os.path.join(FONT_DIR, "Tajawal-Bold.ttf"), size)


def text(draw, xy, s, f, fill=WHITE, anchor="mm", spacing=8):
    draw.multiline_text(xy, s, font=f, fill=fill, anchor=anchor, align="center",
                        direction="rtl", language="ar", spacing=spacing)


def latin(draw, xy, s, size=34, fill=CREAM, anchor="mm"):
    draw.text(xy, s, font=body_b(size), fill=fill, anchor=anchor)


def logo_circle(size, ring=7):
    src = Image.open(os.path.join(A, "logo-v3.jpg")).convert("RGB")
    src = ImageOps.fit(src, (size, size))
    out = Image.new("RGBA", (size + 36, size + 36), (0, 0, 0, 0))
    shadow = Image.new("RGBA", out.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((20, 24, size + 16, size + 20), fill=(0, 0, 0, 150))
    out.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(10)))
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size, size), fill=255)
    out.paste(src, (18, 14), mask)
    d = ImageDraw.Draw(out)
    d.ellipse((18, 14, 18 + size, 14 + size), outline=GOLD + (255,), width=ring)
    return out


def paste_center(base, overlay, cx, cy):
    base.alpha_composite(overlay, (int(cx - overlay.width / 2), int(cy - overlay.height / 2)))


def gold_divider(draw, cx, y, half=150):
    draw.line((cx - half, y, cx - 26, y), fill=GOLD + (255,), width=3)
    draw.line((cx + 26, y, cx + half, y), fill=GOLD + (255,), width=3)
    draw.polygon([(cx, y - 11), (cx + 14, y), (cx, y + 11), (cx - 14, y)], fill=GOLD + (255,))


# Small exact-logo badge for generated scenes.
badge = Image.new("RGBA", (W, H), (0, 0, 0, 0))
badge.alpha_composite(logo_circle(132, ring=5), (36, 36))
badge.save(os.path.join(O, "logo-badge-v4.png"))


def caption(name, main, sub):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    for yy in range(1250, H):
        a = int(205 * ((yy - 1250) / (H - 1250)) ** 1.3)
        d.line([(0, yy), (W, yy)], fill=(2, 34, 23, a))
    d.rounded_rectangle((58, 1438, W - 58, 1728), radius=44,
                        fill=(4, 52, 36, 208), outline=GOLD + (235,), width=3)
    gold_divider(d, W // 2, 1492, 110)
    text(d, (W // 2, 1572), main, display(68), CREAM)
    text(d, (W // 2, 1662), sub, body_b(41), (242, 232, 208))
    im.save(os.path.join(O, name + ".png"))


caption("cap4-hook", "لقمة واحدة تنسيك تعب اليوم؟", "استنى… وهقولك السر")
caption("cap4-french", "السر عند مطبخ دودو", "سندوتشات فرنساوي محشية للآخر")
caption("cap4-syrian", "بطاطس سوري", "بطاطس وتومية ومخلل في رغيف سخن")
caption("cap4-mozzarella", "موتزاريلا تسيح", "تسيح من جمالها في كل لقمة")
caption("cap4-tajine", "طواجن سخنة", "أكلة تقيلة ومظبوطة تفتح نفسك")
caption("cap4-grills", "مشويات على النار", "ريحة وطعم يشهّوك من أول نظرة")
caption("cap4-variety", "اختار اللي نفسك فيه", "كريبات ووجبات وحلويات وأصناف كتير")
caption("cap4-steam", "سخن وشهي", "متجهز بعناية علشان تستمتع بكل لقمة")
caption("cap4-pack", "بيتحضر بعناية", "جوانتي ونضافة وتغليف يحافظ على السخونية")
caption("cap4-phone", "افتح المينيو واطلب على طول", "اختار أكلك وأكّد طلبك من موبايلك")
caption("cap4-door", "ماتخليش الجوع يكسبك", "الطعم اللي نفسك فيه… لحد عندك")

# Finale: exact attached logo on a designed green/cream background (no ZIP photo).
fin = Image.new("RGBA", (W, H), GREEN + (255,))
d = ImageDraw.Draw(fin, "RGBA")
for yy in range(H):
    t = yy / H
    r = int(6 + 10 * t)
    g = int(58 + 34 * (1 - abs(t - 0.42)))
    b = int(38 + 14 * t)
    d.line([(0, yy), (W, yy)], fill=(r, g, b, 255))
d.ellipse((-420, -460, 300, 260), fill=(216, 169, 78, 34))
d.ellipse((820, 1560, 1420, 2160), fill=(216, 169, 78, 28))
paste_center(fin, logo_circle(500, ring=7), W // 2, 470)
text(d, (W // 2, 825), "ماتخليش الجوع يكسبك", display(76), GOLD_LIGHT)
text(d, (W // 2, 915), "مطبخ دودو للأكل البيتي", display(68), CREAM)
gold_divider(d, W // 2, 985, 210)
d.rounded_rectangle((70, 1030, W - 70, 1490), radius=46,
                    fill=(4, 52, 36, 228), outline=GOLD + (240,), width=3)
text(d, (W // 2, 1115), "سوهاج – من 2 الظهر لـ11 بالليل", body_b(46), CREAM)
text(d, (W // 2, 1190), "الشرق، بحري مستشفى الجامعة", body_b(40), (242, 232, 208))
text(d, (W // 2, 1260), "عند مشتل زهور الوادي", body_b(40), (242, 232, 208))
d.rounded_rectangle((165, 1325, W - 165, 1425), radius=50, fill=GOLD + (255,))
text(d, (W // 2, 1377), "واتساب: 01128453664", body(50), GREEN)
latin(d, (W // 2, 1570), "wwwmedo1052-alt.github.io/Dodo", 37, CREAM)
text(d, (W // 2, 1665), "الطعم اللي نفسك فيه… لحد عندك", display(56), CREAM)
fin.convert("RGB").save(os.path.join(O, "finale-v4.jpg"), quality=95)
# Soft steam sprite animated upward over hot-food panels in render_v4.
steam = Image.new("RGBA", (520, 620), (0, 0, 0, 0))
sd = ImageDraw.Draw(steam, "RGBA")
for cx, cy, rx, ry, a in [(150, 470, 95, 150, 70), (260, 360, 80, 170, 85),
                           (370, 470, 95, 150, 70), (205, 210, 62, 130, 60),
                           (320, 190, 58, 125, 55)]:
    sd.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(255, 255, 255, a))
steam = steam.filter(ImageFilter.GaussianBlur(38))
steam.save(os.path.join(O, "steam.png"))

print("overlays v4 done")
