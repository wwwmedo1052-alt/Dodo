"""Build v7 overlays: short punchy Arabic captions, order CTA, simple finale.

All Arabic text, the WhatsApp number and the menu URL are drawn locally
with El Messiri / Tajawal. The logo attached by Mohamed is used as-is
(circle crop + gold ring only).
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

W, H = 1080, 1920
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(BASE, "assets")
O = os.path.join(BASE, "build", "overlays-v7")
os.makedirs(O, exist_ok=True)

GREEN = (4, 48, 33)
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


def latin(draw, xy, s, size=38, fill=CREAM, anchor="mm"):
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
    ImageDraw.Draw(out).ellipse((18, 14, 18 + size, 14 + size),
                                outline=GOLD + (255,), width=ring)
    return out


def paste_center(base, overlay, cx, cy):
    base.alpha_composite(overlay, (int(cx - overlay.width / 2), int(cy - overlay.height / 2)))


def gold_divider(draw, cx, y, half=130):
    draw.line((cx - half, y, cx - 26, y), fill=GOLD + (255,), width=4)
    draw.line((cx + 26, y, cx + half, y), fill=GOLD + (255,), width=4)
    draw.polygon([(cx, y - 13), (cx + 16, y), (cx, y + 13), (cx - 16, y)], fill=GOLD + (255,))


# Small exact-logo badge, top corner only so food stays the hero.
badge = Image.new("RGBA", (W, H), (0, 0, 0, 0))
badge.alpha_composite(logo_circle(118, ring=5), (30, 30))
badge.save(os.path.join(O, "logo-badge-v7.png"))


def caption(name, main, sub, main_size=92, sub_size=50):
    """Large mobile-readable caption panel in the lower fifth."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    for yy in range(1320, H):
        a = int(218 * ((yy - 1320) / (H - 1320)) ** 1.25)
        d.line([(0, yy), (W, yy)], fill=(2, 34, 23, a))
    d.rounded_rectangle((46, 1492, W - 46, 1818), radius=48,
                        fill=(4, 52, 36, 222), outline=GOLD + (245,), width=4)
    gold_divider(d, W // 2, 1552, 120)
    text(d, (W // 2, 1648), main, display(main_size), CREAM, spacing=4)
    text(d, (W // 2, 1752), sub, body_b(sub_size), (242, 232, 208))
    im.save(os.path.join(O, name + ".png"))


caption("cap7-hook", "لقمة واحدة تنسيك تعب اليوم؟", "استنى… وهقولك", 82, 56)
caption("cap7-secret", "السر عند مطبخ دودو", "أكل المطاعم من البيت", 90, 52)
caption("cap7-french", "سندوتشات فرنساوي", "محشية للآخر", 92, 56)
caption("cap7-syrian", "بطاطس سوري", "تومية ومخلل وبطاطس سخنة", 100, 54)
caption("cap7-mozzarella", "موتزاريلا تسيح", "جبنة بتسيح في كل لقمة", 100, 56)
caption("cap7-tajine", "طواجن سخنة", "تقيلة ومظبوطة", 100, 58)
caption("cap7-grills", "مشويات على النار", "ريحة تشهّيك من أول نظرة", 96, 54)
caption("cap7-variety", "اختار اللي نفسك فيه", "كريبات • وجبات • حلويات", 92, 54)
caption("cap7-steam", "سخن وشهي", "متجهز بعناية", 104, 58)
caption("cap7-pack", "بيتحضر بعناية", "نضافة وتغليف يحافظ على السخونية", 96, 52)
caption("cap7-door", "ماتخليش الجوع يكسبك", "الطعم اللي نفسك فيه… لحد عندك", 88, 52)

# Order scene: huge WhatsApp number, impossible to miss on mobile.
im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(im, "RGBA")
for yy in range(1260, H):
    a = int(225 * ((yy - 1260) / (H - 1260)) ** 1.2)
    d.line([(0, yy), (W, yy)], fill=(2, 34, 23, a))
d.rounded_rectangle((42, 1408, W - 42, 1846), radius=50,
                    fill=(4, 52, 36, 232), outline=GOLD + (250,), width=4)
text(d, (W // 2, 1504), "افتح المينيو واطلب على طول", display(76), CREAM)
d.rounded_rectangle((92, 1588, W - 92, 1738), radius=66, fill=GOLD + (255,))
text(d, (W // 2, 1666), "واتساب: 01128453664", body(72), GREEN)
text(d, (W // 2, 1794), "اختار أكلك وأكّد طلبك من موبايلك", body_b(46), (242, 232, 208))
im.save(os.path.join(O, "cap7-phone.png"))

# Simple professional finale: logo, clear CTA, huge number, small details.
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
paste_center(fin, logo_circle(560, ring=8), W // 2, 455)
text(d, (W // 2, 828), "ماتخليش الجوع يكسبك", display(88), GOLD_LIGHT)
text(d, (W // 2, 934), "اطلب دلوقتي من مطبخ دودو", display(72), CREAM)
gold_divider(d, W // 2, 1012, 220)
d.rounded_rectangle((62, 1062, W - 62, 1242), radius=76, fill=GOLD + (255,))
text(d, (W // 2, 1156), "واتساب: 01128453664", body(80), GREEN)
text(d, (W // 2, 1338), "سوهاج – من 2 الظهر لـ11 بالليل", body_b(50), CREAM)
text(d, (W // 2, 1422), "الشرق، بحري مستشفى الجامعة عند مشتل زهور الوادي",
     body_b(40), (242, 232, 208))
latin(d, (W // 2, 1524), "wwwmedo1052-alt.github.io/Dodo", 42, CREAM)
text(d, (W // 2, 1648), "الطعم اللي نفسك فيه… لحد عندك", display(62), CREAM)
fin.convert("RGB").save(os.path.join(O, "finale-v7.jpg"), quality=96)

# Soft steam sprite animated upward over hot food in render_v7.
steam = Image.new("RGBA", (620, 760), (0, 0, 0, 0))
sd = ImageDraw.Draw(steam, "RGBA")
for cx, cy, rx, ry, a in [(150, 600, 72, 190, 52), (255, 470, 58, 225, 66),
                           (365, 590, 76, 190, 54), (470, 455, 54, 215, 60),
                           (205, 255, 42, 165, 44), (325, 220, 38, 175, 48),
                           (440, 260, 42, 155, 42)]:
    sd.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(255, 255, 255, a))
steam = steam.filter(ImageFilter.GaussianBlur(42))
steam.save(os.path.join(O, "steam-v7.png"))

print("overlays v7 done")
