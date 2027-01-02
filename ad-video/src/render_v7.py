"""Render Dodo ad v7: cinematic upgrade of the v6 original.

Same script, scenes, food, identity, colours and exact logo as v6.
Cartoon characters are removed because they clash with the realistic
food photography. The first three seconds use a speed-ramped cinematic
push with a strong impact whoosh and crunch; duplicate/weak framing is
replaced with distinct macro crops; whip/zoom transitions, natural
steam, melting-cheese and sauce-flow highlights, grill embers, short
punchy captions, energetic ducked music and synced effects carry the
rest. Male Egyptian voiceover stays at its natural generated pace.
Finale holds four seconds. Vertical 1080x1920, no prices or offers.
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps


B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(B, "assets")
G = os.path.join(A, "gen-v4")
O = os.path.join(B, "build", "overlays-v7")
os.makedirs(os.path.join(B, "build", "audio"), exist_ok=True)
os.makedirs(os.path.join(B, "output"), exist_ok=True)

W, H, FPS = 1080, 1920, 30
HOOK = "media-generation-vertical-9-16-photorealistic-f-0-cfa59106-6b93-42d1-9d9d-fcb03ed3b263.webp"
SECRET = "media-generation-one-vertical-9-16-photorealist-0-cf2d6707-7a08-4f73-aa7d-260436bbd7cd.webp"
VARIETY = "media-generation-one-vertical-9-16-photorealist-0-35fd7f67-d723-4ce4-ba4d-569da254b433.webp"
ORDER = "media-generation-one-vertical-9-16-photorealist-0-7b3cdccb-50bb-4687-8bfd-4f4066fdf1fc.webp"

# (source, panel, panel_count, caption, duration, camera, effect, sfx,
#  zoom, focus_x). Durations and voice timing are inherited unchanged
# from v6; only framing/effects change, so speech stays in sync.
SEGMENTS = [
    (HOOK,    0, 1, "cap7-hook",       5.00, "hook",      "hook",   "impact", 1.00, 0.50),
    (SECRET,  0, 3, "cap7-secret",     1.80, "pan-right", "none",   "whoosh", 1.00, 0.34),
    (SECRET,  0, 3, "cap7-french",     1.90, "push",      "cheese", "fry",    1.30, 0.63),
    (SECRET,  1, 3, "cap7-syrian",     1.10, "pan-left",  "sauce",  "crunch", 1.14, 0.52),
    (SECRET,  2, 3, "cap7-mozzarella", 1.70, "push",      "cheese", "fry",    1.26, 0.62),
    (VARIETY, 0, 3, "cap7-tajine",     2.70, "pan-right", "steam",  "sizzle", 1.10, 0.46),
    (VARIETY, 1, 3, "cap7-grills",     1.10, "push",      "embers", "grill",  1.24, 0.54),
    (VARIETY, 2, 3, "cap7-variety",    1.65, "pan-left",  "none",   "whoosh", 1.06, 0.50),
    (ORDER,   0, 4, "cap7-steam",      2.90, "push",      "cheese", "sizzle", 1.20, 0.60),
    (ORDER,   1, 4, "cap7-pack",       1.75, "pan-right", "none",   "pop",    1.08, 0.50),
    (ORDER,   2, 4, "cap7-phone",      1.60, "push",      "none",   "tap",    1.10, 0.50),
    (ORDER,   3, 4, "cap7-door",       3.10, "pan-left",  "none",   "chime",  1.08, 0.48),
]
FINALE_DUR = 4.0
TOTAL = sum(s[4] for s in SEGMENTS) + FINALE_DUR
STARTS = np.cumsum([0.0] + [s[4] for s in SEGMENTS])


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(v):
    v = clamp(v)
    return v * v * (3 - 2 * v)


def enhance(img):
    """Restaurant-ad light/colour/sharpness without changing the food."""
    img = ImageEnhance.Color(img).enhance(1.18)
    img = ImageEnhance.Contrast(img).enhance(1.12)
    img = ImageEnhance.Brightness(img).enhance(1.02)
    img = ImageEnhance.Sharpness(img).enhance(1.55)
    # Warm highlights / deep green shadows: split-tone without touching
    # the food's shape or ingredients.
    r, g, b = img.split()
    r = r.point(lambda v: min(255, int(v * 1.045)))
    b = b.point(lambda v: int(v * 0.955))
    return Image.merge("RGB", (r, g, b))


def panel_image(src, panel, count):
    img = Image.open(os.path.join(G, src)).convert("RGB")
    ph = 1920 // count
    return enhance(img.crop((0, panel * ph, 1080, (panel + 1) * ph)))


def vignette(frame):
    """Soft dark edges so the food centre pops; built once and reused."""
    if not hasattr(vignette, "mask"):
        m = Image.new("L", (270, 480), 0)
        d = ImageDraw.Draw(m)
        d.ellipse((-70, -90, 340, 570), fill=255)
        vignette.mask = m.filter(ImageFilter.GaussianBlur(55)).resize((W, H))
    dark = Image.new("RGBA", (W, H), (2, 24, 16, 255))
    frame.paste(Image.composite(frame.convert("RGB"), dark.convert("RGB"),
                                vignette.mask), (0, 0))
    return frame


def draw_flow(frame, t, kind):
    """Glossy melting-cheese strands / sauce sheen moving downward."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, "RGBA")
    if kind == "cheese":
        colour = (255, 238, 190)
        for i, x in enumerate((590, 675, 765, 855)):
            sway = int(14 * math.sin(t * 2.1 + i * 1.7))
            length = 300 + int(90 * (0.5 + 0.5 * math.sin(t * 1.6 + i)))
            d.line([(x, 430), (x + sway, 430 + length)], fill=colour + (72,),
                   width=7 - (i % 2) * 2)
            d.ellipse((x + sway - 9, 430 + length - 6, x + sway + 9,
                       430 + length + 18), fill=colour + (86,))
    else:  # sauce sheen travelling across the wrap
        for i in range(4):
            y = 520 + i * 150 + int(26 * math.sin(t * 2.4 + i))
            x = 250 + int(430 * ((t * 0.32 + i * 0.23) % 1.0))
            d.line([(x, y), (x + 260, y - 54)], fill=(255, 196, 120, 58), width=13)
    frame.alpha_composite(layer.filter(ImageFilter.GaussianBlur(3)))


def draw_embers(frame, t):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, "RGBA")
    for i in range(34):
        seed = (i * 137.5) % 1.0
        x = 90 + int(((i * 173) % 900) + 34 * math.sin(t * 3 + i))
        y = int(1250 - ((t * (150 + seed * 130) + i * 97) % 900))
        r = 3 + (i % 4)
        d.ellipse((x - r, y - r, x + r, y + r),
                  fill=(255, 150 + (i % 3) * 28, 52, 150))
    frame.alpha_composite(layer.filter(ImageFilter.GaussianBlur(1.6)))


def food_frame(panel, count, camera, p, steam_sprite, t, effect="none",
               zoom=1.0, focus_x=0.5):
    """Food fills the frame; cinematic push, pan or speed-ramped hook."""
    if count == 1:
        # Hook: start tight on the bite, reveal fast, then push back in
        # with a speed ramp so the first three seconds never sit still.
        if p < 0.14:
            scale = 1.24 - 0.18 * ease(p / 0.14)
        elif p < 0.60:
            scale = 1.06 + 0.15 * ease((p - 0.14) / 0.46)
        else:
            scale = 1.21 + 0.035 * ease((p - 0.60) / 0.40)
        nw, nh = int(W * scale), int(H * scale)
        big = panel.resize((nw, nh), Image.LANCZOS)
        cx = int((nw - W) * (0.56 - 0.13 * ease(p)))
        cy = int((nh - H) * (0.34 + 0.17 * ease(p)))
        frame = big.crop((cx, cy, cx + W, cy + H)).convert("RGBA")
    else:
        target_h = 1560
        scale = target_h / panel.height * zoom * (1.02 + 0.08 * ease(p))
        nw, nh = int(panel.width * scale), int(panel.height * scale)
        big = panel.resize((nw, nh), Image.LANCZOS)
        span = max(0, nw - W)
        if camera == "pan-right":
            x = int(span * clamp(focus_x - 0.34 + 0.68 * ease(p)))
        elif camera == "pan-left":
            x = int(span * clamp(focus_x + 0.34 - 0.68 * ease(p)))
        else:
            x = int(span * clamp(focus_x + 0.05 * math.sin(p * math.pi)))
        bg = ImageOps.fit(panel, (W, H)).filter(ImageFilter.GaussianBlur(42))
        bg = Image.blend(bg, Image.new("RGB", (W, H), (3, 42, 29)), 0.48)
        frame = bg.convert("RGBA")
        frame.alpha_composite(big.convert("RGBA"), (-x, 0))
        grad = Image.new("RGBA", (W, 420), (0, 0, 0, 0))
        gd = ImageDraw.Draw(grad)
        for yy in range(420):
            gd.line([(0, yy), (W, yy)], fill=(2, 34, 23, int(235 * (yy / 420) ** 1.4)))
        frame.alpha_composite(grad, (0, 1180))
    frame = vignette(frame)
    if effect in ("cheese", "sauce"):
        draw_flow(frame, t, effect)
    if effect == "embers":
        draw_embers(frame, t)
    # Layered natural steam: three wisps at different speeds/opacities.
    strength = 0.72 if effect in ("hook", "steam") else 0.48
    for i in range(3):
        ph = (t * (0.34 + i * 0.07) + i * 0.37) % 1.0
        sx = 230 + i * 300 + int(34 * math.sin(t * 2.2 + i * 2.1))
        sy = int(1040 - ph * 620)
        sp = steam_sprite.copy()
        alpha = sp.split()[3].point(
            lambda a: int(a * strength * (1 - ph * 0.78)))
        sp.putalpha(alpha)
        frame.alpha_composite(sp, (sx - sp.width // 2, sy - sp.height // 2))
    if effect == "hook":
        # Golden light sweep + brief impact flash in the opening beat.
        sweep = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sweep, "RGBA")
        x = int(-420 + (W + 840) * ease(min(1.0, t / 1.15)))
        sd.polygon([(x, 0), (x + 300, 0), (x + 60, H), (x - 240, H)],
                   fill=(255, 205, 110, 54))
        frame.alpha_composite(sweep.filter(ImageFilter.GaussianBlur(46)))
        if t < 0.22:
            flash = Image.new("RGBA", (W, H),
                              (255, 226, 170, int(74 * (1 - t / 0.22))))
            frame.alpha_composite(flash)
    return frame


def transition(a, b, p, idx):
    """Whip-pan / zoom-blur cut with a gold light streak."""
    e = ease(p)
    shift = int(210 * math.sin(math.pi * clamp(p)))
    direction = 1 if idx % 2 == 0 else -1
    aa = Image.new("RGBA", (W, H), (2, 34, 23, 255))
    bb = Image.new("RGBA", (W, H), (2, 34, 23, 255))
    aa.alpha_composite(a, (-direction * shift, 0))
    bb.alpha_composite(b, (direction * (shift // 2), 0))
    radius = 1 + 9 * math.sin(math.pi * clamp(p))
    frame = Image.blend(aa.filter(ImageFilter.GaussianBlur(radius)),
                        bb.filter(ImageFilter.GaussianBlur(radius)), e)
    streak = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(streak, "RGBA")
    x = int(W * e)
    sd.polygon([(x - 150, 0), (x + 40, 0), (x - 190, H), (x - 380, H)],
               fill=(255, 205, 110, int(66 * math.sin(math.pi * clamp(p)))))
    frame.alpha_composite(streak.filter(ImageFilter.GaussianBlur(30)))
    return frame


def render_visual():
    panels = {}
    captions = {}
    for src, panel, count, caption, *_ in SEGMENTS:
        panels[(src, panel)] = panel_image(src, panel, count)
        captions[caption] = Image.open(os.path.join(O, caption + ".png")).convert("RGBA")
    badge = Image.open(os.path.join(O, "logo-badge-v7.png")).convert("RGBA")
    steam = Image.open(os.path.join(O, "steam-v7.png")).convert("RGBA")
    finale = Image.open(os.path.join(O, "finale-v7.jpg")).convert("RGBA")

    def segment_frame(idx, lt):
        src, panel, count, caption, dur, camera, effect, _, zoom, focus = SEGMENTS[idx]
        frame = food_frame(panels[(src, panel)], count, camera, lt / dur, steam,
                           STARTS[idx] + lt, effect, zoom, focus)
        # Caption punches in (scale + fade) then holds steady and readable.
        cap = captions[caption].crop((0, 1260, W, H))
        cp = ease(lt / 0.30)
        if cp < 1:
            cw, ch = int(W * (0.94 + 0.06 * cp)), int(cap.height * (0.94 + 0.06 * cp))
            cap = cap.resize((cw, ch), Image.LANCZOS)
            alpha = cap.split()[3].point(lambda a: int(a * (0.25 + 0.75 * cp)))
            cap.putalpha(alpha)
            frame.alpha_composite(cap, ((W - cw) // 2, H - ch + int((1 - cp) * 34)))
        else:
            frame.alpha_composite(cap, (0, 1260))
        frame.alpha_composite(badge)
        return frame

    visual = os.path.join(B, "build", "visual-v7.mp4")
    proc = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libx264", "-preset", "medium", "-crf", "17",
         "-pix_fmt", "yuv420p", visual],
        stdin=subprocess.PIPE)

    trans = 0.22  # cinematic whip/zoom transitions between scenes
    for idx, seg in enumerate(SEGMENTS):
        dur = seg[4]
        n = int(round(dur * FPS))
        for f in range(n):
            lt = f / FPS
            frame = segment_frame(idx, lt)
            if lt > dur - trans and idx + 1 < len(SEGMENTS):
                nxt = segment_frame(idx + 1, lt - (dur - trans))
                frame = transition(frame, nxt, (lt - (dur - trans)) / trans, idx)
            proc.stdin.write(frame.convert("RGB").tobytes())
    n = int(round(FINALE_DUR * FPS))
    for f in range(n):
        lt = f / FPS
        z = 1 + 0.025 * ease(lt / FINALE_DUR)
        nw, nh = int(W * z), int(H * z)
        frame = finale.resize((nw, nh), Image.LANCZOS).crop(
            ((nw - W) // 2, (nh - H) // 2, (nw - W) // 2 + W, (nh - H) // 2 + H))
        if lt < trans:
            prev = segment_frame(len(SEGMENTS) - 1, SEGMENTS[-1][4] - trans + lt)
            frame = Image.blend(prev, frame, ease(lt / trans))
        proc.stdin.write(frame.convert("RGB").tobytes())
    proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        raise SystemExit(f"ffmpeg visual failed: {proc.returncode}")
    print(f"visual {TOTAL:.2f}s -> {visual}")
    return visual


# ---------------------------------------------------------------- audio ----
SR = 48000
rng = np.random.default_rng(20270102)


def noise_burst(dur, hp=0.92):
    """High-passed noise for frying / sizzling / crunch textures."""
    x = rng.standard_normal(int(SR * dur))
    y = np.empty_like(x)
    prev = 0.0
    for i, v in enumerate(x):
        prev = hp * prev + (1 - hp) * v
        y[i] = v - prev
    return y / (np.max(np.abs(y)) + 1e-9)


def add(track, start, signal, gain):
    i = int(start * SR)
    j = min(len(track), i + len(signal))
    if j > i:
        track[i:j] += gain * signal[:j - i]


def sfx_track():
    track = np.zeros(int(SR * TOTAL))
    for idx, seg in enumerate(SEGMENTS):
        start, kind = STARTS[idx], seg[7]
        if idx > 0:
            sig = noise_burst(0.34, 0.80)
            env_w = np.sin(np.pi * np.arange(len(sig)) / len(sig)) ** 2
            add(track, start - 0.20, sig * env_w, 0.17)
        if kind == "impact":
            tt = np.arange(int(SR * 0.85)) / SR
            add(track, 0.02, np.sin(2 * np.pi * (150 - 92 * tt / 0.85) * tt)
                * np.exp(-tt * 4.2), 0.72)
            sig = noise_burst(0.65, 0.78)
            env_w = np.sin(np.pi * np.arange(len(sig)) / len(sig)) ** 1.5
            add(track, 0.02, sig * env_w, 0.34)
            for k in range(5):
                add(track, 0.72 + k * 0.30,
                    noise_burst(0.14, 0.86) * np.exp(-np.arange(int(SR * 0.14)) / (SR * 0.034)),
                    0.34)
            dur = 2.6
            sig = noise_burst(dur, 0.94)
            env_s = np.minimum(1, np.arange(len(sig)) / (SR * 0.2)) \
                * np.exp(-np.arange(len(sig)) / (SR * dur * 1.5))
            add(track, 0.25, sig * env_s, 0.15)
        elif kind == "crunch":
            for k in range(4):
                add(track, start + 0.55 + k * 0.34,
                    noise_burst(0.13, 0.86) * np.exp(-np.arange(int(SR * 0.13)) / (SR * 0.035)),
                    0.30)
        elif kind in ("fry", "sizzle", "grill"):
            dur = min(seg[4], 2.4)
            sig = noise_burst(dur, 0.94)
            crackle = (rng.random(len(sig)) > 0.997).astype(float)
            crackle = np.convolve(crackle, np.exp(-np.arange(240) / 45.0))[:len(sig)]
            env = np.minimum(1, np.arange(len(sig)) / (SR * 0.25)) \
                * np.exp(-np.arange(len(sig)) / (SR * dur * 1.4))
            add(track, start + 0.1, (sig * 0.7 + crackle * 1.6) * env,
                0.16 if kind == "fry" else 0.20)
        elif kind == "whoosh":
            dur = 0.42
            sig = noise_burst(dur, 0.80)
            env = np.sin(np.pi * np.arange(len(sig)) / len(sig)) ** 2
            add(track, start, sig * env, 0.20)
        elif kind == "pop":
            tt = np.arange(int(SR * 0.16)) / SR
            add(track, start + 0.9, np.sin(2 * np.pi * (520 - 260 * tt / 0.16) * tt)
                * np.exp(-tt * 26), 0.32)
        elif kind == "tap":
            for k in range(2):
                tt = np.arange(int(SR * 0.07)) / SR
                add(track, start + 0.45 + k * 0.55,
                    np.sin(2 * np.pi * 1450 * tt) * np.exp(-tt * 70), 0.22)
        elif kind == "chime":
            for k, freq in enumerate((880, 1174.66)):
                tt = np.arange(int(SR * 0.7)) / SR
                add(track, start + 0.35 + k * 0.22,
                    np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 5.5), 0.16)
    # Logo sting as the finale lands, then silence under the held card.
    finale_start = TOTAL - FINALE_DUR
    for k, freq in enumerate((523.25, 659.25, 783.99)):
        tt = np.arange(int(SR * 1.1)) / SR
        add(track, finale_start + 0.08 + k * 0.16,
            np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 3.4), 0.20)
    return track


def music_track(voice_env):
    """Energetic original restaurant groove, ducked under the voice."""
    n = int(SR * TOTAL)
    tt = np.arange(n) / SR
    music = np.zeros(n)
    bpm = 132.0
    beat = 60.0 / bpm
    # Am - F - C - G chord stabs + bass, one bar each, looping.
    chords = [(220.00, 261.63, 329.63), (174.61, 220.00, 261.63),
              (261.63, 329.63, 392.00), (196.00, 246.94, 293.66)]
    bar = beat * 4
    for b in range(int(TOTAL / bar) + 1):
        chord = chords[b % 4]
        for step in range(8):
            st = b * bar + step * beat / 2
            if st > TOTAL:
                break
            i = int(st * SR)
            # kick on beats, clap on 2/4, hats on offbeats
            if step % 2 == 0:
                x = np.arange(int(SR * 0.22)) / SR
                add(music, st, np.sin(2 * np.pi * (118 - 55 * x / 0.22) * x)
                    * np.exp(-x * 17), 0.85)
            if step in (2, 6):
                add(music, st, noise_burst(0.16, 0.75)
                    * np.exp(-np.arange(int(SR * 0.16)) / (SR * 0.045)), 0.34)
            add(music, st + beat / 4, noise_burst(0.05, 0.96)
                * np.exp(-np.arange(int(SR * 0.05)) / (SR * 0.012)), 0.16)
            # bass pulse + short chord stab
            x = np.arange(int(SR * beat / 2)) / SR
            add(music, st, np.sin(2 * np.pi * chord[0] / 2 * x)
                * np.exp(-x * 5.5), 0.42)
            if step in (0, 3, 6):
                for freq in chord:
                    add(music, st, (np.sin(2 * np.pi * freq * x)
                                    + 0.3 * np.sin(4 * np.pi * freq * x))
                        * np.exp(-x * 7.5), 0.10)
    # fade in/out and duck under speech (voice envelope, smoothed)
    music *= np.minimum(1, tt / 0.5) * np.minimum(1, np.maximum(0, (TOTAL - tt) / 1.4))
    duck = 1.0 - 0.78 * voice_env
    return music * duck


def voice_envelope():
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i",
         os.path.join(A, "voice-v6-natural-male-150.mp3"),
         "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
    voice = np.frombuffer(raw, dtype="<f4").astype(float)
    env = np.zeros(int(SR * TOTAL))
    lead = int(0.15 * SR)
    seg = np.abs(voice)
    # 90ms RMS-ish envelope, normalised, then smoothed for gentle ducking
    win = int(SR * 0.09)
    kernel = np.ones(win) / win
    smooth = np.convolve(seg, kernel, mode="same")
    smooth = np.clip(smooth / (np.percentile(smooth, 92) + 1e-9), 0, 1)
    smooth = np.convolve(smooth, np.ones(int(SR * 0.22)) / int(SR * 0.22), mode="same")
    env[lead:lead + len(smooth)] = smooth[:len(env) - lead]
    return env


def write_wav(path, mono):
    stereo = np.column_stack([mono, np.roll(mono, 180)])
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(stereo, -1, 1) * 32767).astype("<i2").tobytes())


def main():
    visual = render_visual()
    env = voice_envelope()
    music = music_track(env)
    music *= 0.62 / (np.max(np.abs(music)) + 1e-9)
    music_path = os.path.join(B, "build", "audio", "music-v7-ducked.wav")
    write_wav(music_path, music)
    sfx = sfx_track()
    sfx_path = os.path.join(B, "build", "audio", "sfx-v7.wav")
    write_wav(sfx_path, sfx)

    out = os.path.join(B, "output", "dodo-ad-professional-preview-v7.mp4")
    # Voice plays at its generated natural pace: no atempo anywhere.
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", visual,
         "-i", os.path.join(A, "voice-v6-natural-male-150.mp3"),
         "-i", music_path, "-i", sfx_path,
         "-filter_complex",
         "[1:a]adelay=150|150,volume=1.34,highpass=f=70,equalizer=f=3200:width_type=o:width=1.2:g=2.2,equalizer=f=180:width_type=o:width=1:g=-1.2,"
         "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160,"
         "pan=stereo|c0=c0|c1=c0[voice];"
         "[2:a]volume=0.34[music];"
         "[3:a]volume=0.85[sfx];"
         "[voice][music][sfx]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
         "loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000[a]",
         "-map", "0:v", "-map", "[a]", "-t", f"{TOTAL:.3f}",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", out], check=True)
    print(out)


if __name__ == "__main__":
    main()
