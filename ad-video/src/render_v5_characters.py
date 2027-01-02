"""Render Dodo ad v5 with animated characters and a slower voice acting out the script.

Mohamed asked for character movement, not just food shots. Video generation
is unavailable for this account/region, so consistent cartoon characters
(the Dodo chef and a young customer) are animated frame-by-frame with Pillow
over generated, text-free food scenes that match each spoken line:
tired customer walks in and takes a bite, the chef presents sandwiches /
Syrian potato / mozzarella, shows tajines and grills, packs with gloved
hands, the customer orders on his phone and receives the bag at his door.
Arabic captions and the exact attached logo are added locally.

v5: Mohamed said the v4 voice was too fast, so the voiceover runs at
atempo=0.83 (was 1.04) and every segment duration is stretched by the
same 1.04/0.83 ratio, keeping each scene synced to its spoken line with
more comfortable pauses between sentences. Total about 29.5s.
"""
import math
import os
import subprocess
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(B, "assets")
G = os.path.join(A, "gen-v4")
O = os.path.join(B, "build", "overlays-v4")
os.makedirs(os.path.join(B, "build", "audio"), exist_ok=True)
os.makedirs(os.path.join(B, "output"), exist_ok=True)

W, H, FPS = 1080, 1920, 24
HOOK = "media-generation-vertical-9-16-photorealistic-f-0-cfa59106-6b93-42d1-9d9d-fcb03ed3b263.webp"
SECRET = "media-generation-one-vertical-9-16-photorealist-0-cf2d6707-7a08-4f73-aa7d-260436bbd7cd.webp"
VARIETY = "media-generation-one-vertical-9-16-photorealist-0-35fd7f67-d723-4ce4-ba4d-569da254b433.webp"
ORDER = "media-generation-one-vertical-9-16-photorealist-0-7b3cdccb-50bb-4687-8bfd-4f4066fdf1fc.webp"

# (source, panel, panel_count, caption, duration, action)
SEGMENTS = [
    (HOOK, 0, 1, "cap4-hook", 4.76, "bite"),
    (SECRET, 0, 3, "cap4-french", 2.26, "present"),
    (SECRET, 1, 3, "cap4-syrian", 2.26, "present"),
    (SECRET, 2, 3, "cap4-mozzarella", 2.26, "present"),
    (VARIETY, 0, 3, "cap4-tajine", 2.00, "stir"),
    (VARIETY, 1, 3, "cap4-grills", 2.00, "grill"),
    (VARIETY, 2, 3, "cap4-variety", 2.00, "present"),
    (ORDER, 0, 4, "cap4-steam", 2.00, "taste"),
    (ORDER, 1, 4, "cap4-pack", 2.26, "pack"),
    (ORDER, 2, 4, "cap4-phone", 2.26, "phone"),
    (ORDER, 3, 4, "cap4-door", 2.00, "door"),
]
FINALE_DUR = 3.4
TOTAL = sum(s[4] for s in SEGMENTS) + FINALE_DUR

SKIN = (243, 192, 150)
SKIN2 = (232, 170, 128)
GREEN = (7, 96, 62)
GREEN_D = (4, 62, 42)
CREAM = (255, 248, 232)
GOLD = (216, 169, 78)
HAIR = (38, 30, 28)
SHIRT = (52, 84, 96)
PANTS = (44, 48, 66)


def rr(d, box, radius=0, **kw):
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    radius = max(0, min(int(radius), (x1 - x0) // 2 - 1, (y1 - y0) // 2 - 1))
    if radius <= 0:
        d.rectangle((x0, y0, x1, y1), **{k: v for k, v in kw.items() if k in ("fill", "outline", "width")})
    else:
        d.rounded_rectangle( (x0, y0, x1, y1), radius=radius, **kw)


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(v):
    v = clamp(v)
    return v * v * (3 - 2 * v)


def limb(d, x1, y1, x2, y2, width, color):
    d.line((x1, y1, x2, y2), fill=color, width=int(width))
    r = width / 2
    d.ellipse((x1 - r, y1 - r, x1 + r, y1 + r), fill=color)
    d.ellipse((x2 - r, y2 - r, x2 + r, y2 + r), fill=color)


def heart(d, cx, cy, s, color=(232, 84, 96)):
    d.ellipse((cx - s, cy - s * 0.75, cx, cy + s * 0.25), fill=color)
    d.ellipse((cx, cy - s * 0.75, cx + s, cy + s * 0.25), fill=color)
    d.polygon([(cx - s * 0.92, cy), (cx + s * 0.92, cy), (cx, cy + s * 1.15)], fill=color)


def sparkle(d, cx, cy, s, color=GOLD):
    d.polygon([(cx, cy - s), (cx + s * 0.28, cy - s * 0.28), (cx + s, cy),
               (cx + s * 0.28, cy + s * 0.28), (cx, cy + s),
               (cx - s * 0.28, cy + s * 0.28), (cx - s, cy),
               (cx - s * 0.28, cy - s * 0.28)], fill=color)


def steam_puffs(d, cx, cy, t, n=3, scale=1.0):
    for i in range(n):
        ph = (t * 0.55 + i / n) % 1.0
        x = cx + (i - (n - 1) / 2) * 54 * scale + 16 * math.sin(t * 3 + i * 2)
        y = cy - ph * 190 * scale
        r = (16 + ph * 30) * scale
        a = int(82 * (1 - ph))
        d.ellipse((x - r, y - r * 1.35, x + r, y + r * 1.35),
                  fill=(255, 255, 255, a))


def sandwich(d, cx, cy, s, angle=0):
    # Simple stuffed French sandwich with cheese strands.
    rr(d, (cx - 120 * s, cy - 42 * s, cx + 120 * s, cy + 42 * s),
                        radius=int(40 * s), fill=(238, 196, 128), outline=(196, 140, 78), width=max(2, int(5 * s)))
    d.rectangle((cx - 112 * s, cy - 16 * s, cx + 112 * s, cy + 20 * s), fill=(112, 176, 92))
    for i in range(5):
        x = cx - 84 * s + i * 42 * s
        d.ellipse((x - 20 * s, cy - 26 * s, x + 20 * s, cy + 8 * s), fill=(226, 92, 72))
        d.line((x, cy + 14 * s, x + 8 * s, cy + 58 * s), fill=(250, 214, 120), width=max(2, int(6 * s)))


def face(d, cx, cy, r, mood, blink):
    eye_y = cy - r * 0.08
    for sx in (-1, 1):
        ex = cx + sx * r * 0.36
        if blink or mood == "happy_closed":
            d.arc((ex - r * 0.16, eye_y - r * 0.12, ex + r * 0.16, eye_y + r * 0.16),
                  start=15, end=165, fill=HAIR, width=max(3, int(r * 0.07)))
        elif mood == "tired":
            d.line((ex - r * 0.15, eye_y, ex + r * 0.15, eye_y), fill=HAIR, width=max(3, int(r * 0.07)))
            d.arc((ex - r * 0.18, eye_y - r * 0.30, ex + r * 0.18, eye_y + r * 0.02),
                  start=200, end=340, fill=HAIR, width=max(3, int(r * 0.06)))
        else:
            d.ellipse((ex - r * 0.09, eye_y - r * 0.13, ex + r * 0.09, eye_y + r * 0.13), fill=HAIR)
            d.ellipse((ex - r * 0.03, eye_y - r * 0.10, ex + r * 0.04, eye_y - r * 0.02), fill=(255, 255, 255))
        # brows
        by = eye_y - r * 0.34 + (r * 0.10 if mood == "tired" else 0)
        d.line((ex - r * 0.17, by + (r * 0.06 if mood == "tired" else 0),
                ex + r * 0.17, by), fill=HAIR, width=max(3, int(r * 0.07)))
    # nose + cheeks
    d.arc((cx - r * 0.08, cy + r * 0.02, cx + r * 0.12, cy + r * 0.30),
          start=300, end=80, fill=SKIN2, width=max(3, int(r * 0.06)))
    for sx in (-1, 1):
        d.ellipse((cx + sx * r * 0.58 - r * 0.17, cy + r * 0.22,
                   cx + sx * r * 0.58 + r * 0.17, cy + r * 0.44), fill=(246, 168, 150))
    if mood == "tired":
        d.arc((cx - r * 0.24, cy + r * 0.52, cx + r * 0.24, cy + r * 0.86),
              start=205, end=335, fill=(150, 74, 62), width=max(3, int(r * 0.08)))
    elif mood == "bite":
        d.ellipse((cx - r * 0.20, cy + r * 0.34, cx + r * 0.20, cy + r * 0.72), fill=(128, 54, 48))
        rr(d, (cx - r * 0.18, cy + r * 0.34, cx + r * 0.18, cy + r * 0.47),
                            radius=max(2,int(r * 0.05)), fill=(255, 255, 255))
    else:
        d.arc((cx - r * 0.30, cy + r * 0.18, cx + r * 0.30, cy + r * 0.72),
              start=18, end=162, fill=(150, 74, 62), width=max(4, int(r * 0.09)))


def customer(img, cx, ground, s, t, mood="happy", walk=0.0, arm_l=None, arm_r=None,
             slump=0.0, flip=1):
    """Young male customer. cx/ground in px, s = height scale (~1 => 640px)."""
    d = ImageDraw.Draw(img, "RGBA")
    bob = abs(math.sin(walk * math.pi * 2)) * 14 * s if walk else math.sin(t * 2.2) * 5 * s
    hip_y = ground - 250 * s - bob
    sh_y = hip_y - 205 * s + slump * 34 * s
    head_r = 86 * s
    head_cx = cx + flip * slump * 26 * s
    head_cy = sh_y - head_r - 26 * s + slump * 30 * s
    swing = math.sin(walk * math.pi * 2) * 62 * s if walk else 26 * s
    # legs + shoes
    for sx, ph in ((-1, swing), (1, -swing)):
        knee = (cx + sx * 44 * s + ph * 0.55, hip_y + 128 * s)
        foot = (cx + sx * 52 * s + ph, ground - (abs(ph) * 0.22 if walk else 0))
        limb(d, cx + sx * 36 * s, hip_y, knee[0], knee[1], 46 * s, PANTS)
        limb(d, knee[0], knee[1], foot[0], foot[1] - 12 * s, 40 * s, PANTS)
        rr(d, (foot[0] - 34 * s, foot[1] - 24 * s, foot[0] + 52 * s, foot[1]),
                            radius=int(10 * s), fill=(240, 240, 238), outline=(180, 180, 180), width=2)
    # torso
    rr(d, (cx - 92 * s, sh_y - 18 * s, cx + 92 * s, hip_y + 42 * s),
                        radius=int(52 * s), fill=SHIRT)
    rr(d, (cx - 92 * s, hip_y + 18 * s, cx + 92 * s, hip_y + 48 * s),
                        radius=int(12 * s), fill=(40, 66, 76))
    # arms (default: relaxed swing; arm_l/arm_r override hand targets)
    aswing = math.sin(walk * math.pi * 2) * 44 * s if walk else math.sin(t * 2.2) * 8 * s
    hands = {}
    for side, sx in (("l", -1), ("r", 1)):
        sh = (cx + sx * 84 * s, sh_y + 22 * s)
        target = arm_l if side == "l" else arm_r
        if target is None:
            hand = (cx + sx * 128 * s + (aswing if sx < 0 else -aswing), hip_y + 66 * s)
        else:
            hand = target
        elbow = ((sh[0] + hand[0]) / 2 + sx * 34 * s, (sh[1] + hand[1]) / 2 + 42 * s)
        limb(d, sh[0], sh[1], elbow[0], elbow[1], 44 * s, SHIRT)
        limb(d, elbow[0], elbow[1], hand[0], hand[1], 36 * s, SKIN)
        d.ellipse((hand[0] - 24 * s, hand[1] - 24 * s, hand[0] + 24 * s, hand[1] + 24 * s), fill=SKIN)
        hands[side] = hand
    # neck + head + hair
    d.rectangle((head_cx - 26 * s, head_cy + head_r * 0.55, head_cx + 26 * s, sh_y + 8 * s), fill=SKIN2)
    d.ellipse((head_cx - head_r, head_cy - head_r, head_cx + head_r, head_cy + head_r), fill=SKIN)
    d.pieslice((head_cx - head_r * 1.04, head_cy - head_r * 1.18,
                head_cx + head_r * 1.04, head_cy + head_r * 0.42),
               start=180, end=360, fill=HAIR)
    d.ellipse((head_cx - head_r * 0.72, head_cy - head_r * 1.02,
               head_cx + head_r * 0.30, head_cy - head_r * 0.52), fill=HAIR)
    blink = (t % 3.4) < 0.12
    face(d, head_cx, head_cy + 8 * s, head_r * 0.92, mood, blink)
    return {"head": (head_cx, head_cy), "mouth": (head_cx, head_cy + head_r * 0.52),
            "hands": hands, "shoulder_y": sh_y}


def chef(img, cx, ground, s, t, mood="happy", arm_l=None, arm_r=None, bounce=0.0):
    """Dodo chef: green hijab, chef hat, white coat, green apron (logo-like)."""
    d = ImageDraw.Draw(img, "RGBA")
    bob = math.sin(t * 3.0) * 6 * s + bounce
    hip_y = ground - 235 * s - bob
    sh_y = hip_y - 200 * s
    head_r = 84 * s
    head_cy = sh_y - head_r - 30 * s
    # skirt/apron lower body + shoes
    d.polygon([(cx - 96 * s, hip_y), (cx + 96 * s, hip_y),
               (cx + 122 * s, ground - 26 * s), (cx - 122 * s, ground - 26 * s)], fill=GREEN_D)
    for sx in (-1, 1):
        rr(d, (cx + sx * 62 * s - 40 * s, ground - 30 * s,
                             cx + sx * 62 * s + 48 * s, ground),
                            radius=int(12 * s), fill=(60, 44, 36))
    # coat + apron
    rr(d, (cx - 98 * s, sh_y - 20 * s, cx + 98 * s, hip_y + 56 * s),
                        radius=int(54 * s), fill=CREAM)
    rr(d, (cx - 72 * s, sh_y + 52 * s, cx + 72 * s, hip_y + 62 * s),
                        radius=int(30 * s), fill=GREEN)
    d.rectangle((cx - 72 * s, sh_y + 52 * s, cx + 72 * s, sh_y + 78 * s), fill=GOLD)
    # arms
    hands = {}
    for side, sx in (("l", -1), ("r", 1)):
        sh = (cx + sx * 88 * s, sh_y + 24 * s)
        target = arm_l if side == "l" else arm_r
        if target is None:
            hand = (cx + sx * 138 * s, hip_y + 40 * s + math.sin(t * 3 + sx) * 10 * s)
        else:
            hand = target
        elbow = ((sh[0] + hand[0]) / 2 + sx * 36 * s, (sh[1] + hand[1]) / 2 + 44 * s)
        limb(d, sh[0], sh[1], elbow[0], elbow[1], 46 * s, CREAM)
        limb(d, elbow[0], elbow[1], hand[0], hand[1], 36 * s, SKIN)
        d.ellipse((hand[0] - 24 * s, hand[1] - 24 * s, hand[0] + 24 * s, hand[1] + 24 * s), fill=SKIN)
        hands[side] = hand
    # hijab + face + chef hat
    d.ellipse((cx - head_r * 1.22, head_cy - head_r * 1.22,
               cx + head_r * 1.22, head_cy + head_r * 1.38), fill=GREEN)
    d.polygon([(cx - head_r * 1.05, head_cy + head_r * 0.7),
               (cx + head_r * 1.05, head_cy + head_r * 0.7),
               (cx + head_r * 0.72, sh_y + 66 * s), (cx - head_r * 0.72, sh_y + 66 * s)], fill=GREEN)
    d.ellipse((cx - head_r * 0.80, head_cy - head_r * 0.86,
               cx + head_r * 0.80, head_cy + head_r * 0.92), fill=SKIN)
    d.arc((cx - head_r * 0.82, head_cy - head_r * 0.92, cx + head_r * 0.82, head_cy + head_r * 0.30),
          start=185, end=355, fill=CREAM, width=max(4, int(13 * s)))
    blink = (t % 3.1) < 0.12
    face(d, cx, head_cy + 6 * s, head_r * 0.78, mood, blink)
    hat_y = head_cy - head_r * 1.28
    for dx, r in ((-52, 52), (0, 64), (52, 52)):
        d.ellipse((cx + (dx - r) * s, hat_y - r * 1.25 * s, cx + (dx + r) * s, hat_y + r * 0.55 * s),
                  fill=(255, 255, 255), outline=(222, 218, 205), width=2)
    rr(d, (cx - 74 * s, hat_y - 6 * s, cx + 74 * s, hat_y + 34 * s),
                        radius=int(14 * s), fill=(255, 255, 255), outline=(222, 218, 205), width=2)
    return {"head": (cx, head_cy), "hands": hands, "shoulder_y": sh_y}


def tray(d, cx, cy, s):
    d.ellipse((cx - 150 * s, cy - 22 * s, cx + 150 * s, cy + 26 * s), fill=(198, 202, 206),
              outline=(150, 155, 160), width=3)
    d.ellipse((cx - 128 * s, cy - 16 * s, cx + 128 * s, cy + 16 * s), fill=(226, 230, 233))


def bag(d, cx, cy, s, open_top=0.0):
    d.polygon([(cx - 92 * s, cy - 110 * s), (cx + 92 * s, cy - 110 * s),
               (cx + 106 * s, cy + 130 * s), (cx - 106 * s, cy + 130 * s)],
              fill=(214, 178, 128), outline=(176, 140, 92), width=3)
    d.rectangle((cx - 92 * s, cy - 110 * s, cx + 92 * s, cy - 78 * s), fill=(196, 158, 108))
    if open_top > 0:
        d.ellipse((cx - 92 * s, cy - 132 * s, cx + 92 * s, cy - 84 * s), fill=(120, 88, 56))


def phone(d, cx, cy, s, tap=0.0):
    rr(d, (cx - 78 * s, cy - 150 * s, cx + 78 * s, cy + 150 * s),
                        radius=int(30 * s), fill=(24, 26, 30))
    rr(d, (cx - 66 * s, cy - 136 * s, cx + 66 * s, cy + 136 * s),
                        radius=int(22 * s), fill=CREAM)
    d.rectangle((cx - 66 * s, cy - 136 * s, cx + 66 * s, cy - 78 * s), fill=GREEN)
    for i in range(3):
        y = cy - 56 * s + i * 62 * s
        rr(d, (cx - 52 * s, y, cx + 52 * s, y + 48 * s), radius=int(12 * s),
                            fill=(255, 255, 255), outline=(222, 214, 192), width=2)
        d.ellipse((cx + 14 * s, y + 7 * s, cx + 46 * s, y + 41 * s), fill=(232, 168, 92))
        rr(d, (cx - 44 * s, y + 14 * s, cx + 2 * s, y + 24 * s), radius=4, fill=(214, 220, 208))
        rr(d, (cx - 44 * s, y + 30 * s, cx - 12 * s, y + 39 * s), radius=4, fill=(228, 232, 224))
    rr(d, (cx - 52 * s, cy + 96 * s, cx + 52 * s, cy + 128 * s),
                        radius=int(14 * s), fill=GREEN)
    if tap > 0:
        r = (18 + tap * 46) * s
        d.ellipse((cx + 30 * s - r, cy + 112 * s - r, cx + 30 * s + r, cy + 112 * s + r),
                  outline=GOLD, width=max(3, int(6 * s * (1 - tap))))


def segment_background(src, panel, count, caption):
    img = Image.open(os.path.join(G, src)).convert("RGB")
    ph = 1920 // count
    crop = img.crop((0, panel * ph, 1080, (panel + 1) * ph))
    bg = ImageOps.fit(crop, (W, H)).filter(ImageFilter.GaussianBlur(36))
    bg = Image.blend(bg, Image.new("RGB", (W, H), (4, 48, 33)), 0.42).convert("RGBA")
    if count == 1:
        fg = ImageOps.fit(crop, (W, 1180))
        y = 120
    else:
        fg = crop.resize((1080, 760 if count == 3 else 700), Image.LANCZOS)
        y = 170
    # rounded card with gold border + shadow
    card = Image.new("RGBA", (W + 40, fg.height + 40), (0, 0, 0, 0))
    cd = ImageDraw.Draw(card)
    rr(cd, (14, 18, W + 26, fg.height + 34), radius=46, fill=(0, 0, 0, 130))
    card = card.filter(ImageFilter.GaussianBlur(10))
    bg.alpha_composite(card, (-20, y - 12))
    mask = Image.new("L", fg.size, 0)
    rr(ImageDraw.Draw(mask), (0, 0, W, fg.height), radius=42, fill=255)
    bg.paste(fg, (0, y), mask)
    d = ImageDraw.Draw(bg, "RGBA")
    rr(d, (3, y + 3, W - 3, y + fg.height - 3), radius=42,
                        outline=GOLD + (255,), width=5)
    cap = Image.open(os.path.join(O, caption + ".png")).convert("RGBA")
    badge = Image.open(os.path.join(O, "logo-badge-v4.png")).convert("RGBA")
    return bg, cap, badge, y + fg.height


def draw_action(img, action, lt, dur, card_bottom):
    """lt = local time in segment. Characters act in front of the food card."""
    d = ImageDraw.Draw(img, "RGBA")
    ground = 1435
    p = clamp(lt / dur)
    if action == "bite":
        # Walk in tired (0-1.2s), raise sandwich (1.2-2.2), bite + smile (2.2+).
        walk_p = ease(lt / 1.2)
        cx = 180 + walk_p * 330
        walking = lt < 1.2
        bite_p = ease((lt - 1.5) / 0.8)
        mood = "tired" if lt < 2.3 else ("bite" if lt < 3.0 else "happy_closed")
        slump = 1 - ease((lt - 2.2) / 0.7)
        # sandwich target: low tray -> mouth
        sx = cx + 215
        sy = 1180 - bite_p * 330
        info = customer(img, cx, ground, 1.30, lt, mood=mood,
                        walk=(lt * 1.6 if walking else 0), slump=slump,
                        arm_r=(sx - 105, sy + 26), arm_l=(sx - 150, sy + 60))
        mx, my = info["mouth"]
        if bite_p > 0.55:
            for i in range(4):
                x = mx - 26 + i * 18
                d.line((x, my + 8, sx - 70 + i * 34, sy + 30), fill=(250, 214, 120), width=6)
        sandwich(d, sx, sy, 1.28)
        steam_puffs(d, sx, sy - 60, lt, 3, 0.9)
        if lt < 1.4:
            for i in range(3):
                zz = 30 + i * 16
                zx = cx + 120 + i * 52
                zy = 700 - i * 64 - (lt * 26 % 20)
                d.line((zx, zy, zx + zz, zy), fill=(190, 220, 240), width=7)
                d.line((zx + zz, zy, zx, zy + zz), fill=(190, 220, 240), width=7)
                d.line((zx, zy + zz, zx + zz, zy + zz), fill=(190, 220, 240), width=7)
        if lt > 2.9:
            for i in range(3):
                heart(d, cx + 210 + i * 86, 760 - ((lt - 2.9) * 90 + i * 36) % 150, 24)
    elif action in ("present", "stir", "grill", "taste"):
        enter = ease(lt / 0.45)
        cx = 300 + (1 - enter) * -360
        wave = math.sin(lt * 6.5) * 46
        if action == "present":
            tray_y = 1065 + math.sin(lt * 3.2) * 14
            chef(img, cx, ground, 1.30, lt, mood="happy",
                 arm_r=(cx + 300, tray_y + 30),
                 arm_l=(cx - 190, 900 + wave))
            tray(d, cx + 330, tray_y + 44, 1.0)
            sandwich(d, cx + 330, tray_y - 26, 0.92)
            steam_puffs(d, cx + 330, tray_y - 90, lt, 3, 0.85)
        elif action == "stir":
            stir_x = cx + 300 + math.cos(lt * 7) * 44
            stir_y = 1035 + math.sin(lt * 7) * 30
            chef(img, cx, ground, 1.30, lt, mood="happy",
                 arm_r=(stir_x, stir_y), arm_l=(cx + 205, 1115))
            d.ellipse((cx + 185, 1065, cx + 465, 1185), fill=(146, 84, 52), outline=(110, 60, 36), width=5)
            d.ellipse((cx + 205, 1078, cx + 445, 1148), fill=(206, 84, 52))
            limb(d, stir_x, stir_y, cx + 330 + math.cos(lt * 7) * 30, 1105, 15, (150, 150, 155))
            steam_puffs(d, cx + 325, 1035, lt, 4, 1.0)
        elif action == "grill":
            flip_p = (lt * 1.4) % 1.0
            chef(img, cx, ground, 1.30, lt, mood="happy",
                 arm_r=(cx + 315, 1045 + math.sin(lt * 5.2) * 34),
                 arm_l=(cx - 185, 930 + wave * 0.6))
            rr(d, (cx + 185, 1095, cx + 485, 1185), radius=26, fill=(44, 42, 46))
            for i in range(5):
                x = cx + 215 + i * 58
                fh = 66 + 30 * math.sin(lt * 13 + i * 1.7)
                d.polygon([(x - 20, 1105), (x + 20, 1105), (x, 1105 - fh)], fill=(244, 130, 40))
                d.polygon([(x - 10, 1105), (x + 10, 1105), (x, 1105 - fh * 0.62)], fill=(252, 196, 70))
            for i in range(3):
                y = 1072 - (math.sin(flip_p * math.pi) * 58 if i == 1 else 0)
                rr(d, (cx + 225 + i * 86, y, cx + 297 + i * 86, y + 34),
                                    radius=15, fill=(168, 96, 58), outline=(128, 68, 40), width=3)
            steam_puffs(d, cx + 335, 985, lt, 3, 0.8)
        else:  # taste
            fork_p = ease((lt - 0.35) / 0.75)
            chef(img, cx, ground, 1.30, lt, mood="happy_closed" if lt > 1.15 else "happy",
                 arm_r=(cx + 270 - fork_p * 150, 1010 - fork_p * 150),
                 arm_l=(cx + 215, 1125))
            d.ellipse((cx + 190, 1080, cx + 470, 1195), fill=(250, 248, 240), outline=(205, 200, 185), width=4)
            d.ellipse((cx + 225, 1096, cx + 435, 1172), fill=(232, 168, 92))
            fx, fy = cx + 270 - fork_p * 150, 1010 - fork_p * 150
            limb(d, fx, fy, fx + 66, fy + 74, 12, (170, 175, 180))
            for i in range(3):
                d.line((fx + 40 + i * 16, fy + 58, cx + 300 + i * 26, 1112),
                       fill=(250, 214, 120), width=6)
            steam_puffs(d, cx + 330, 1045, lt, 3, 0.9)
            if lt > 1.15:
                heart(d, cx + 250, 800 - (lt - 1.15) * 70, 26)
        for i in range(4):
            sparkle(d, 760 + (i % 2) * 150, 760 + (i // 2) * 150 + math.sin(lt * 4 + i) * 16,
                    20 + 8 * math.sin(lt * 6 + i * 2))
    elif action == "pack":
        enter = ease(lt / 0.4)
        cx = 330 + (1 - enter) * -380
        close_p = ease((lt - 0.75) / 0.7)
        box_x, box_y = cx + 335, 1125
        press = math.sin(clamp((lt - 1.35) / 0.45) * math.pi) * 22 if lt > 1.35 else 0
        chef(img, cx, ground, 1.30, lt, mood="happy",
             arm_r=(box_x + 88, box_y - 96 + close_p * 62 + press),
             arm_l=(box_x - 88, box_y - 96 + close_p * 62 + press))
        # takeaway box with closing lid flaps + gloved hands
        d.polygon([(box_x - 150, box_y - 40), (box_x + 150, box_y - 40),
                   (box_x + 128, box_y + 105), (box_x - 128, box_y + 105)],
                  fill=(252, 250, 244), outline=(205, 198, 180), width=4)
        d.ellipse((box_x - 118, box_y - 72, box_x + 118, box_y - 18), fill=(232, 168, 92))
        lid_h = 86 * (1 - close_p)
        d.polygon([(box_x - 150, box_y - 40), (box_x, box_y - 40 - lid_h),
                   (box_x, box_y - 40)], fill=(240, 236, 224), outline=(205, 198, 180))
        d.polygon([(box_x + 150, box_y - 40), (box_x, box_y - 40 - lid_h),
                   (box_x, box_y - 40)], fill=(246, 242, 232), outline=(205, 198, 180))
        for sx in (-1, 1):
            hx, hy = box_x + sx * 88, box_y - 96 + close_p * 62 + press
            d.ellipse((hx - 34, hy - 30, hx + 34, hy + 30), fill=(245, 248, 250),
                      outline=(200, 208, 214), width=3)
        steam_puffs(d, box_x, box_y - 105, lt, 2, 0.7)
        if lt > 1.45:
            sparkle(d, box_x + 175, box_y - 130, 26)
            sparkle(d, box_x - 180, box_y - 95, 20)
    elif action == "phone":
        enter = ease(lt / 0.4)
        cx = 400 + (1 - enter) * -420
        tap = (lt * 1.5) % 1.0 if lt > 0.55 else 0
        px, py = cx + 300, 1015
        customer(img, cx, ground, 1.30, lt, mood="happy",
                 arm_r=(px + 62, py + 105), arm_l=(px - 78, py + 88))
        phone(d, px, py, 1.05, tap=tap)
        if lt > 1.25:
            # success check pop
            pop = ease((lt - 1.25) / 0.3)
            r = 58 * pop
            d.ellipse((px + 120 - r, py - 235 - r, px + 120 + r, py - 235 + r), fill=GREEN,
                      outline=GOLD, width=5)
            d.line((px + 120 - r * 0.45, py - 235, px + 120 - r * 0.12, py - 235 + r * 0.38),
                   fill=(255, 255, 255), width=max(4, int(13 * pop)))
            d.line((px + 120 - r * 0.12, py - 235 + r * 0.38, px + 120 + r * 0.5, py - 235 - r * 0.4),
                   fill=(255, 255, 255), width=max(4, int(13 * pop)))
    elif action == "door":
        # Customer left, courier arm + bag from right, handoff, hearts.
        enter = ease(lt / 0.4)
        cx = 360 + (1 - enter) * -400
        hand_p = ease((lt - 0.35) / 0.65)
        bag_x = 880 - hand_p * 235
        bag_y = 1085 + math.sin(lt * 3.4) * 10
        reach = ease((lt - 0.55) / 0.6)
        customer(img, cx, ground, 1.30, lt, mood="happy_closed" if lt > 1.05 else "happy",
                 arm_r=(cx + 150 + reach * 190, 1085), arm_l=(cx - 135, 1175))
        # courier sleeve + glove from the right edge
        limb(d, 1120, 985, bag_x + 92, bag_y - 92, 58, (38, 92, 70))
        bag(d, bag_x, bag_y, 1.0, open_top=clamp((lt - 1.0) / 0.4))
        d.ellipse((bag_x + 58, bag_y - 128, bag_x + 126, bag_y - 62), fill=SKIN)
        steam_puffs(d, bag_x, bag_y - 135, lt, 3, 0.8)
        if lt > 1.05:
            for i in range(3):
                heart(d, cx + 190 + i * 80, 790 - ((lt - 1.05) * 110 + i * 34) % 160, 24)


def main():
    backgrounds = []
    for src, panel, count, caption, dur, action in SEGMENTS:
        backgrounds.append(segment_background(src, panel, count, caption))
    finale = Image.open(os.path.join(O, "finale-v4.jpg")).convert("RGBA")

    visual = os.path.join(B, "build", "visual-v5.mp4")
    proc = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libx264", "-preset", "medium", "-crf", "18",
         "-pix_fmt", "yuv420p", visual],
        stdin=subprocess.PIPE)

    t = 0.0
    for (src, panel, count, caption, dur, action), (bg, cap, badge, card_bottom) in zip(SEGMENTS, backgrounds):
        n = int(round(dur * FPS))
        for f in range(n):
            lt = f / FPS
            frame = bg.copy()
            # slow push-in on the whole scene
            z = 1 + 0.018 * (lt / dur)
            nw, nh = int(W * z), int(H * z)
            frame = frame.resize((nw, nh), Image.BILINEAR).crop(
                ((nw - W) // 2, (nh - H) // 2, (nw - W) // 2 + W, (nh - H) // 2 + H))
            draw_action(frame, action, lt, dur, card_bottom)
            frame.alpha_composite(cap)
            frame.alpha_composite(badge)
            # fade in/out 0.12s between segments
            fade = min(1.0, lt / 0.12, (dur - lt) / 0.12)
            if fade < 1.0:
                black = Image.new("RGBA", (W, H), (2, 26, 18, int(255 * (1 - clamp(fade)))))
                frame.alpha_composite(black)
            proc.stdin.write(frame.convert("RGB").tobytes())
            t += 1 / FPS
    n = int(round(FINALE_DUR * FPS))
    for f in range(n):
        lt = f / FPS
        z = 1 + 0.02 * (lt / FINALE_DUR)
        nw, nh = int(W * z), int(H * z)
        frame = finale.resize((nw, nh), Image.BILINEAR).crop(
            ((nw - W) // 2, (nh - H) // 2, (nw - W) // 2 + W, (nh - H) // 2 + H))
        if lt < 0.15:
            black = Image.new("RGBA", (W, H), (2, 26, 18, int(255 * (1 - lt / 0.15))))
            frame.alpha_composite(black)
        proc.stdin.write(frame.convert("RGB").tobytes())
    proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        raise SystemExit(f"ffmpeg visual failed: {proc.returncode}")
    print(f"visual {TOTAL:.2f}s -> {visual}")

    # Gentle original music bed, generated locally.
    sr = 48000
    tt = np.arange(int(sr * TOTAL)) / sr
    audio = np.zeros_like(tt)
    chords = [(220.00, 261.63, 329.63), (174.61, 220.00, 261.63),
              (196.00, 246.94, 293.66), (164.81, 196.00, 246.94)]
    bar_len = TOTAL / 6
    for bar in range(6):
        chord = chords[bar % 4]
        start = bar * bar_len
        for j, freq in enumerate(chord):
            st = start + j * 0.5
            idx = (tt >= st) & (tt < st + bar_len - 0.3)
            x = tt[idx] - st
            env = (1 - np.exp(-x * 8)) * np.exp(-x * 0.8)
            audio[idx] += 0.16 * env * (np.sin(2 * np.pi * freq * x)
                                         + 0.35 * np.sin(4 * np.pi * freq * x)
                                         + 0.12 * np.sin(6 * np.pi * freq * x))
        idx = (tt >= start) & (tt < start + bar_len - 0.2)
        x = tt[idx] - start
        audio[idx] += 0.10 * (1 - np.exp(-x * 5)) * np.exp(-x * 0.5) \
            * np.sin(2 * np.pi * (chord[0] / 2) * x)
    audio *= 0.55 / np.max(np.abs(audio))
    stereo = np.column_stack([audio, np.roll(audio, 240)])
    music_path = os.path.join(B, "build", "audio", "music-v5.wav")
    with wave.open(music_path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(stereo, -1, 1) * 32767).astype("<i2").tobytes())

    out = os.path.join(B, "output", "dodo-ad-professional-preview-v5.mp4")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", visual,
         "-i", os.path.join(A, "voice-v3.mp3"), "-i", music_path,
         "-filter_complex",
         "[1:a]atempo=0.83,adelay=200|200,volume=1.35,highpass=f=70,"
         "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160[voice];"
         f"[2:a]volume=0.16,afade=t=in:st=0:d=0.6,afade=t=out:st={TOTAL - 1.2:.2f}:d=1.2[music];"
         "[voice][music]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,"
         "alimiter=limit=0.92,aresample=48000[a]",
         "-map", "0:v", "-map", "[a]", "-t", f"{TOTAL:.3f}",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", out], check=True)
    print(out)


if __name__ == "__main__":
    main()
