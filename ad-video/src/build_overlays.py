"""Build Arabic overlays and designed scenes for the Dodo ad (v2).

Typography: El Messiri (bold variation) for display headings and Tajawal for
body/details. Font files live in assets/fonts/ and are documented in README.
The real page logo is used in the intro, as a small badge during food scenes,
inside the phone mock-up, and in the finale. It is only circle-cropped with a
gold ring; the artwork itself is not redrawn or distorted.
"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
import os

W, H = 1080, 1920
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(BASE, "assets")
O = os.path.join(BASE, "build", "overlays")
os.makedirs(O, exist_ok=True)

GREEN = (4, 48, 33)
GREEN2 = (7, 82, 55)
GOLD = (216, 169, 78)
GOLD_LIGHT = (240, 205, 128)
CREAM = (255, 248, 232)
WHITE = (255, 255, 255)

FONT_DIR = os.path.join(A, "fonts")
MESSIRI = os.path.join(FONT_DIR, "ElMessiri[wght].ttf")
TAJAWAL = os.path.join(FONT_DIR, "Tajawal-Regular.ttf")
TAJAWAL_B = os.path.join(FONT_DIR, "Tajawal-Bold.ttf")
TAJAWAL_XB = os.path.join(FONT_DIR, "Tajawal-ExtraBold.ttf")


def display(size):
    f = ImageFont.truetype(MESSIRI, size)
    try:
        f.set_variation_by_axes([700])
    except Exception:
        pass
    return f


def body(size, bold=True):
    return ImageFont.truetype(TAJAWAL_XB if bold else TAJAWAL, size)


def body_b(size):
    return ImageFont.truetype(TAJAWAL_B, size)


def text(draw, xy, s, f, fill=WHITE, anchor="mm", stroke=0, spacing=8):
    draw.multiline_text(
        xy, s, font=f, fill=fill, anchor=anchor, align="center",
        direction="rtl", language="ar", stroke_width=stroke,
        stroke_fill=(0, 0, 0), spacing=spacing,
    )


def latin(draw, xy, s, size=34, fill=CREAM, anchor="mm"):
    draw.text(xy, s, font=body_b(size), fill=fill, anchor=anchor)


def logo_circle(size, ring=7, filename="logo.jpg"):
    src = Image.open(os.path.join(A, filename)).convert("RGB")
    src = ImageOps.fit(src, (size, size))
    out = Image.new("RGBA", (size + 36, size + 36), (0, 0, 0, 0))
    shadow = Image.new("RGBA", out.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((20, 24, size + 16, size + 20), fill=(0, 0, 0, 150))
    out.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(10)))
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size, size), fill=255)
    out.paste(src, (18, 14), mask)
    d = ImageDraw.Draw(out)
    d.ellipse((18, 14, 18 + size, 14 + size), outline=GOLD + (255,), width=ring)
    d.ellipse((18 + ring + 5, 14 + ring + 5, 18 + size - ring - 5, 14 + size - ring - 5),
              outline=(255, 235, 190, 150), width=2)
    return out


def paste_center(base, overlay, cx, cy):
    base.alpha_composite(overlay, (int(cx - overlay.width / 2), int(cy - overlay.height / 2)))


def blurred_bg(filename, darken=0.55, blur=22):
    bg = ImageOps.fit(Image.open(os.path.join(A, filename)).convert("RGB"), (W, H))
    bg = bg.filter(ImageFilter.GaussianBlur(blur))
    return Image.blend(bg, Image.new("RGB", (W, H), GREEN), darken).convert("RGBA")


def gold_divider(draw, cx, y, half=170):
    draw.line((cx - half, y, cx - 26, y), fill=GOLD + (255,), width=3)
    draw.line((cx + 26, y, cx + half, y), fill=GOLD + (255,), width=3)
    draw.polygon([(cx, y - 11), (cx + 14, y), (cx, y + 11), (cx - 14, y)], fill=GOLD + (255,))


def pill(draw, box, label, size=38, fill=GREEN2, fg=CREAM, outline=GOLD):
    draw.rounded_rectangle(box, radius=(box[3] - box[1]) // 2,
                           fill=fill + (242,), outline=outline + (255,), width=3)
    text(draw, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2 - 2), label, body(size), fg)


# Intro scene: real page logo over a blurred real-food background.
intro = blurred_bg("menu-03.jpg", darken=0.62, blur=26)
d = ImageDraw.Draw(intro, "RGBA")
for yy in range(H):
    a = int(120 * abs(yy - H / 2) / (H / 2))
    d.line([(0, yy), (W, yy)], fill=(2, 28, 19, a))
paste_center(intro, logo_circle(590, ring=8), W // 2, 650)
text(d, (W // 2, 1125), "أكل المطاعم من البيت", display(82), CREAM)
gold_divider(d, W // 2, 1215, 210)
text(d, (W // 2, 1305), "طواجن • مشويات • سندوتشات • كريبات", body_b(43), (242, 232, 208))
pill(d, (250, 1405, 830, 1505), "سوهاج  |  من 2 الظهر لـ11 بالليل", 40)
text(d, (W // 2, 1615), "أكل بيتي يشهي… ويطمنك", display(58), GOLD_LIGHT)
intro.convert("RGB").save(os.path.join(O, "intro.jpg"), quality=95)

# Small logo badge used during food scenes.
badge = Image.new("RGBA", (W, H), (0, 0, 0, 0))
badge.alpha_composite(logo_circle(150, ring=5), (42, 42))
badge.save(os.path.join(O, "logo-badge.png"))


def caption(name, main, sub, detail=None, y=1515):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    for yy in range(1080, H):
        a = int(218 * ((yy - 1080) / (H - 1080)) ** 1.25)
        d.line([(0, yy), (W, yy)], fill=(2, 34, 23, a))
    d.rounded_rectangle((58, y - 128, W - 58, y + 178), radius=44,
                        fill=(4, 52, 36, 205), outline=GOLD + (235,), width=3)
    gold_divider(d, W // 2, y - 82, 120)
    text(d, (W // 2, y - 8), main, display(72), CREAM)
    text(d, (W // 2, y + 72), sub, body_b(42), (242, 232, 208))
    if detail:
        text(d, (W // 2, y + 132), detail, body(35, bold=False), (214, 226, 210))
    im.save(os.path.join(O, name + ".png"))


caption("cap1", "أكل بيتي بطعم المطاعم",
        "طواجن ومشويات وسندوتشات تفتح النفس",
        "من مطبخ دودو… لحد باب بيتك")
caption("cap2", "بيتحضر بعناية",
        "نضافة في التحضير وتغليف يحافظ على السخونية",
        "طلبك يوصل سخن وجاهز على الأكل")

# Trust pills for the packaging scene.
trust = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(trust, "RGBA")
for i, label in enumerate(["جوانتي ونضافة", "تغليف بعناية", "يوصل سخن"]):
    y = 250 + i * 112
    pill(d, (W - 430, y, W - 58, y + 88), label, 40)
trust.save(os.path.join(O, "trust-pills.png"))

# Variety scenes: one detailed caption per real food photo.
variety = [
    ("سندوتشات", "سندوتشات فرنساوي تشهي"),
    ("مشويات", "مشويات على أصولها"),
    ("طواجن", "طواجن سخنة وغنية"),
    ("كريبات", "كريبات محشية ومشبعة"),
    ("وجبات", "وجبات كاملة تشبعك"),
    ("حلويات", "حلويات تكمل اليوم"),
]
for i, (label, detail) in enumerate(variety):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    for yy in range(1080, H):
        a = int(218 * ((yy - 1080) / (H - 1080)) ** 1.25)
        d.line([(0, yy), (W, yy)], fill=(2, 34, 23, a))
    pill(d, (W - 390, 74, W - 58, 176), label, 50)
    d.rounded_rectangle((58, 1387, W - 58, 1693), radius=44,
                        fill=(4, 52, 36, 205), outline=GOLD + (235,), width=3)
    gold_divider(d, W // 2, 1433, 120)
    text(d, (W // 2, 1507), "اختار اللي نفسك فيه", display(72), CREAM)
    text(d, (W // 2, 1587), detail, body_b(44), (242, 232, 208))
    text(d, (W // 2, 1647), "أقسام كتير… وكل واحد يلاقي مزاجه", body(35, bold=False), (214, 226, 210))
    im.save(os.path.join(O, f"variety{i}.png"))


def phone_base():
    bg = blurred_bg("menu-03.jpg", darken=0.48, blur=20)
    d = ImageDraw.Draw(bg, "RGBA")
    px, py, pw, ph = 225, 92, 630, 1285
    d.rounded_rectangle((px - 18, py - 6, px + pw + 18, py + ph + 26), radius=78, fill=(0, 0, 0, 130))
    d.rounded_rectangle((px - 14, py - 14, px + pw + 14, py + ph + 14), radius=74, fill=(16, 16, 16, 255))
    d.rounded_rectangle((px, py, px + pw, py + ph), radius=60, fill=(250, 247, 238, 255))
    d.rounded_rectangle((px + 215, py + 18, px + 415, py + 50), radius=16, fill=(25, 25, 25, 255))
    d.rounded_rectangle((px, py, px + pw, py + 205), radius=60, fill=GREEN + (255,))
    d.rectangle((px, py + 145, px + pw, py + 205), fill=GREEN + (255,))
    bg.alpha_composite(logo_circle(128, ring=4, filename="logo-v3.jpg"), (px + pw - 168, py + 42))
    text(d, (px + pw - 196, py + 92), "مطبخ دودو", display(52), CREAM, anchor="rm")
    text(d, (px + pw - 196, py + 150), "أكل المطاعم من البيت", body_b(31), (232, 221, 196), anchor="rm")
    return bg, d, px, py, pw, ph


def steps_row(d, labels, first_number, y=1510):
    n = len(labels)
    span = (W - 380) // max(n - 1, 1)
    for i, s in enumerate(labels):
        cx = W - 190 - i * span if n > 1 else W // 2
        if i < n - 1:
            nx = W - 190 - (i + 1) * span
            d.line((cx - 58, y, nx + 58, y), fill=GOLD + (190,), width=5)
        d.ellipse((cx - 46, y - 46, cx + 46, y + 46), fill=GOLD + (255,),
                  outline=(255, 240, 205, 255), width=3)
        latin(d, (cx, y - 2), str(first_number + i), 42, GREEN)
        text(d, (cx, y + 92), s, body_b(37), CREAM)


# Phone 1: browse the menu.
bg, d, px, py, pw, ph = phone_base()
d.rounded_rectangle((px + 38, py + 232, px + pw - 38, py + 312), radius=40,
                    fill=(255, 255, 255, 255), outline=(222, 214, 192, 255), width=2)
text(d, (px + pw - 70, py + 274), "ابحث عن أكلك…", body_b(34), (130, 130, 120), anchor="rm")
cats = ["الكل", "سندوتشات", "مشويات", "طواجن"]
widths = [118, 196, 150, 132]
x = px + pw - 38
for i, (c, wdt) in enumerate(zip(cats, widths)):
    x -= wdt
    fill = GREEN2 if i == 0 else (238, 232, 214)
    fg = CREAM if i == 0 else GREEN
    d.rounded_rectangle((x, py + 338, x + wdt, py + 414), radius=38,
                        fill=fill + (255,),
                        outline=GOLD + (255,) if i == 0 else (214, 205, 180, 255), width=2)
    text(d, (x + wdt / 2, py + 378), c, body_b(33), fg)
    x -= 16
cards = [("menu-01.jpg", "مشويات"), ("menu-05.jpg", "كريبات"),
         ("menu-10.jpg", "طواجن"), ("menu-08.jpg", "حلويات")]
for i, (fn, label) in enumerate(cards):
    cx = px + 38 + (i % 2) * 292
    cy = py + 448 + (i // 2) * 360
    d.rounded_rectangle((cx, cy, cx + 262, cy + 332), radius=30,
                        fill=(255, 255, 255, 255), outline=(225, 218, 200, 255), width=2)
    im = ImageOps.fit(Image.open(os.path.join(A, fn)).convert("RGB"), (262, 228))
    m = Image.new("L", (262, 228), 0)
    md = ImageDraw.Draw(m)
    md.rounded_rectangle((0, 0, 262, 228), radius=30, fill=255)
    md.rectangle((0, 170, 262, 228), fill=255)
    bg.paste(im, (cx, cy), m)
    text(d, (cx + 196, cy + 282), label, body_b(38), GREEN, anchor="rm")
    d.ellipse((cx + 24, cy + 252, cx + 84, cy + 312), fill=GOLD + (255,))
    d.line((cx + 39, cy + 282, cx + 69, cy + 282), fill=GREEN + (255,), width=6)
    d.line((cx + 54, cy + 267, cx + 54, cy + 297), fill=GREEN + (255,), width=6)
steps_row(d, ["افتح المينيو", "اختار ودوس إضافة"], 1, y=1505)
text(d, (W // 2, 1705), "شوف الأقسام والأصناف واختار على مهلك", body_b(40), (242, 232, 208))
bg.convert("RGB").save(os.path.join(O, "phone-menu.jpg"), quality=95)

# Phone 2: checkout details.
bg, d, px, py, pw, ph = phone_base()
text(d, (px + pw - 44, py + 272), "إتمام الطلب", display(54), GREEN, anchor="rm")
text(d, (px + pw - 44, py + 332), "راجع طلبك واملأ بياناتك", body_b(34), (110, 112, 104), anchor="rm")
fields = ["الاسم", "رقم الموبايل", "العنوان", "ملاحظات (اختياري)"]
for i, label in enumerate(fields):
    fy = py + 392 + i * 142
    d.rounded_rectangle((px + 38, fy, px + pw - 38, fy + 108), radius=28,
                        fill=(255, 255, 255, 255), outline=(214, 205, 180, 255), width=2)
    text(d, (px + pw - 72, fy + 56), label, body_b(38), (96, 104, 96), anchor="rm")
    d.ellipse((px + 58, fy + 34, px + 98, fy + 74), outline=GOLD + (255,), width=4)
by = py + 392 + 4 * 142 + 28
d.rounded_rectangle((px + 38, by, px + pw - 38, by + 112), radius=56, fill=GREEN2 + (255,))
text(d, (px + pw // 2, by + 58), "تأكيد الطلب", display(50), WHITE)
steps_row(d, ["راجع السلة", "املأ بياناتك وأكّد"], 3, y=1505)
text(d, (W // 2, 1705), "الاسم والموبايل والعنوان… وبس", body_b(40), (242, 232, 208))
bg.convert("RGB").save(os.path.join(O, "phone-checkout.jpg"), quality=95)

# Finale: logo, address, hours, WhatsApp and menu URL.
fin = blurred_bg("finale-chicken.jpg", darken=0.58, blur=18)
d = ImageDraw.Draw(fin, "RGBA")
for yy in range(H):
    a = int(150 * abs(yy - 760) / 1160)
    d.line([(0, yy), (W, yy)], fill=(2, 28, 19, min(a, 170)))
paste_center(fin, logo_circle(470, ring=7), W // 2, 505)
text(d, (W // 2, 855), "مطبخ دودو للأكل البيتي", display(76), CREAM)
gold_divider(d, W // 2, 935, 210)
text(d, (W // 2, 1015), "أكل يطمنك من أول لقمة", display(54), GOLD_LIGHT)
d.rounded_rectangle((70, 1105, W - 70, 1565), radius=46,
                    fill=(4, 52, 36, 222), outline=GOLD + (240,), width=3)
text(d, (W // 2, 1185), "سوهاج، الشرق", body_b(46), CREAM)
text(d, (W // 2, 1255), "بحري مستشفى الجامعة عند مشتل زهور الوادي", body_b(40), (242, 232, 208))
pill(d, (215, 1325, W - 215, 1425), "من 2 الظهر لـ11 بالليل", 42)
d.rounded_rectangle((165, 1450, W - 165, 1550), radius=50, fill=GOLD + (255,))
text(d, (W // 2, 1502), "واتساب: 01128453664", body(50), GREEN)
latin(d, (W // 2, 1645), "wwwmedo1052-alt.github.io/Dodo", 37, CREAM)
text(d, (W // 2, 1735), "افتح المينيو واطلب دلوقتي", display(56), CREAM)
fin.convert("RGB").save(os.path.join(O, "finale.jpg"), quality=95)

# --- v3: exact attached logo, revised script captions and finale ---
badge3 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
badge3.alpha_composite(logo_circle(150, ring=5, filename="logo-v3.jpg"), (42, 42))
badge3.save(os.path.join(O, "logo-badge-v3.png"))

def caption3(name, main, sub, detail=None):
    caption(name, main, sub, detail)

caption3("cap3-hook", "لقمة واحدة تنسيك تعب اليوم؟",
         "استنى… وهقولك السر", "مطبخ دودو للأكل البيتي")
caption3("cap3-secret", "السر عند مطبخ دودو",
         "سندوتشات فرنساوي محشية للآخر", "بطاطس سوري وموتزاريلا تسيح من جمالها")
caption3("cap3-variety", "اختار اللي نفسك فيه",
         "طواجن ومشويات وأصناف كتير", "أكلة تقيلة ومظبوطة تفتح نفسك")
caption3("cap3-order", "بيتحضر بعناية… واطلب من المينيو",
         "سخن وشهي ومتجهز بعناية", "افتح المينيو واطلب على طول")

# Logo reveal overlay for the secret scene (exact attached artwork, circle crop only).
reveal = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(reveal, "RGBA")
d.rounded_rectangle((205, 92, W - 205, 712), radius=64, fill=(255, 248, 232, 238), outline=GOLD + (255,), width=4)
paste_center(reveal, logo_circle(500, ring=7, filename="logo-v3.jpg"), W // 2, 402)
reveal.save(os.path.join(O, "logo-reveal-v3.png"))

# Small labels for the three secret-scene food shots.
for name, label in [("secret-syrian", "بطاطس سوري"), ("secret-burger", "برجر محشي موتزاريلا"), ("secret-mozzarella", "موتزاريلا تسيح")]:
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    pill(d, (W - 520, 74, W - 58, 176), label, 44)
    im.save(os.path.join(O, name + ".png"))

# Variety labels for v3.
for i, label in enumerate(["طواجن", "مشويات", "كريبات", "وجبات", "حلويات"]):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    pill(d, (W - 390, 74, W - 58, 176), label, 50)
    im.save(os.path.join(O, f"variety3-{i}.png"))

# Finale v3: exact attached logo over a real-food background.
fin3 = blurred_bg("food-zip/33 - فرخة كاملة ورز وسلطة - المشويات.jpg", darken=0.58, blur=18)
d = ImageDraw.Draw(fin3, "RGBA")
for yy in range(H):
    a = int(150 * abs(yy - 760) / 1160)
    d.line([(0, yy), (W, yy)], fill=(2, 28, 19, min(a, 170)))
paste_center(fin3, logo_circle(470, ring=7, filename="logo-v3.jpg"), W // 2, 455)
text(d, (W // 2, 790), "ماتخليش الجوع يكسبك", display(76), GOLD_LIGHT)
text(d, (W // 2, 875), "مطبخ دودو للأكل البيتي", display(68), CREAM)
gold_divider(d, W // 2, 945, 210)
d.rounded_rectangle((70, 990, W - 70, 1450), radius=46,
                    fill=(4, 52, 36, 222), outline=GOLD + (240,), width=3)
text(d, (W // 2, 1070), "سوهاج – من 2 الظهر لـ11 بالليل", body_b(46), CREAM)
text(d, (W // 2, 1145), "الشرق، بحري مستشفى الجامعة", body_b(40), (242, 232, 208))
text(d, (W // 2, 1215), "عند مشتل زهور الوادي", body_b(40), (242, 232, 208))
d.rounded_rectangle((165, 1280, W - 165, 1380), radius=50, fill=GOLD + (255,))
text(d, (W // 2, 1332), "واتساب: 01128453664", body(50), GREEN)
latin(d, (W // 2, 1525), "wwwmedo1052-alt.github.io/Dodo", 37, CREAM)
text(d, (W // 2, 1615), "الطعم اللي نفسك فيه… لحد عندك", display(56), CREAM)
fin3.convert("RGB").save(os.path.join(O, "finale-v3.jpg"), quality=95)

print("overlays v3 done")
