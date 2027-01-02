"""Render Dodo ad v6: food-first professional social ad.

Mohamed's v6 brief: cartoon character in only two scenes and never
covering the food; food images large and central with cinematic camera
push-ins / lateral pans and natural steam; enhanced light and colour
without changing the real food; larger Arabic captions; fast smooth
transitions; synced fry/grill/crunch sound effects; energetic restaurant
music ducked under the voice; a newly generated male Egyptian voiceover
at a natural human speaking pace (no atempo stretching); a clear order
scene with a huge WhatsApp number; a simple professional finale with the
exact logo; vertical 1080x1920. No food item from the current ad is
removed and no prices or offers are added.
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render_v5_characters import chef, customer  # noqa: E402  (character drawing only)

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(B, "assets")
G = os.path.join(A, "gen-v4")
O = os.path.join(B, "build", "overlays-v6")
os.makedirs(os.path.join(B, "build", "audio"), exist_ok=True)
os.makedirs(os.path.join(B, "output"), exist_ok=True)

W, H, FPS = 1080, 1920, 30
HOOK = "media-generation-vertical-9-16-photorealistic-f-0-cfa59106-6b93-42d1-9d9d-fcb03ed3b263.webp"
SECRET = "media-generation-one-vertical-9-16-photorealist-0-cf2d6707-7a08-4f73-aa7d-260436bbd7cd.webp"
VARIETY = "media-generation-one-vertical-9-16-photorealist-0-35fd7f67-d723-4ce4-ba4d-569da254b433.webp"
ORDER = "media-generation-one-vertical-9-16-photorealist-0-7b3cdccb-50bb-4687-8bfd-4f4066fdf1fc.webp"

# (source, panel, panel_count, caption, duration, camera, character, sfx)
# Durations follow the sentence timing of the natural-speed voiceover
# (0.15s lead-in): hook question, secret, French, Syrian, mozzarella,
# tajines, grills, variety, hot/steam, packing, phone order, door.
SEGMENTS = [
    (HOOK,    0, 1, "cap6-hook",       5.00, "push",      None,       "crunch"),
    (SECRET,  0, 3, "cap6-secret",     1.80, "pan-right", "chef",     "whoosh"),
    (SECRET,  0, 3, "cap6-french",     1.90, "push",      None,       "fry"),
    (SECRET,  1, 3, "cap6-syrian",     1.10, "pan-left",  None,       "crunch"),
    (SECRET,  2, 3, "cap6-mozzarella", 1.70, "push",      None,       "fry"),
    (VARIETY, 0, 3, "cap6-tajine",     2.70, "pan-right", None,       "sizzle"),
    (VARIETY, 1, 3, "cap6-grills",     1.10, "push",      None,       "grill"),
    (VARIETY, 2, 3, "cap6-variety",    1.65, "pan-left",  None,       "whoosh"),
    (ORDER,   0, 4, "cap6-steam",      2.90, "push",      None,       "sizzle"),
    (ORDER,   1, 4, "cap6-pack",       1.75, "pan-right", None,       "pop"),
    (ORDER,   2, 4, "cap6-phone",      1.60, "push",      None,       "tap"),
    (ORDER,   3, 4, "cap6-door",       3.10, "pan-left",  "customer", "chime"),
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
    img = ImageEnhance.Color(img).enhance(1.14)
    img = ImageEnhance.Contrast(img).enhance(1.09)
    img = ImageEnhance.Brightness(img).enhance(1.035)
    img = ImageEnhance.Sharpness(img).enhance(1.45)
    return img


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


def food_frame(panel, count, camera, p, steam_sprite, t):
    """Food fills the frame; camera pushes in or pans laterally across it."""
    if count == 1:
        # Hook portrait: slow push toward the sandwich and first bite.
        scale = 1.04 + 0.13 * ease(p)
        nw, nh = int(W * scale), int(H * scale)
        big = panel.resize((nw, nh), Image.LANCZOS)
        cx = int((nw - W) * (0.50 - 0.06 * ease(p)))
        cy = int((nh - H) * (0.42 + 0.10 * ease(p)))
        frame = big.crop((cx, cy, cx + W, cy + H)).convert("RGBA")
    else:
        # Wide food panel scaled tall and panned across: filling, cheese,
        # tajine and grill details stay huge while the camera travels.
        target_h = 1560
        scale = target_h / panel.height * (1.03 + 0.07 * ease(p))
        nw, nh = int(panel.width * scale), int(panel.height * scale)
        big = panel.resize((nw, nh), Image.LANCZOS)
        if camera == "pan-right":
            x = int((nw - W) * (0.08 + 0.84 * ease(p)))
        elif camera == "pan-left":
            x = int((nw - W) * (0.92 - 0.84 * ease(p)))
        else:  # push: stay near centre, scale does the work
            x = int((nw - W) * 0.5)
        bg = ImageOps.fit(panel, (W, H)).filter(ImageFilter.GaussianBlur(42))
        bg = Image.blend(bg, Image.new("RGB", (W, H), (4, 48, 33)), 0.45)
        frame = bg.convert("RGBA")
        frame.alpha_composite(big.convert("RGBA"), (-x, 0))
        # blend the food band into the blurred backdrop at the bottom
        grad = Image.new("RGBA", (W, 420), (0, 0, 0, 0))
        gd = ImageDraw.Draw(grad)
        for yy in range(420):
            gd.line([(0, yy), (W, yy)], fill=(2, 34, 23, int(235 * (yy / 420) ** 1.4)))
        frame.alpha_composite(grad, (0, 1180))
    frame = vignette(frame)
    # Natural rising steam over the hot food, subtle and looping.
    for i in range(2):
        ph = (t * 0.42 + i * 0.5) % 1.0
        sx = 250 + i * 330 + int(26 * math.sin(t * 2.4 + i * 2.1))
        sy = int(1010 - ph * 560)
        sp = steam_sprite.copy()
        alpha = sp.split()[3].point(lambda a: int(a * 0.55 * (1 - ph * 0.75)))
        sp.putalpha(alpha)
        frame.alpha_composite(sp, (sx - sp.width // 2, sy - sp.height // 2))
    return frame


def draw_character(frame, kind, lt, dur):
    """Small character at the frame edge in two scenes only, off the food."""
    p = ease(lt / 0.45)
    if kind == "chef":
        cx = int(185 - (1 - p) * 300)
        wave = math.sin(lt * 6.5) * 34
        chef(frame, cx, 1478, 0.60, lt, mood="happy",
             arm_r=(cx + 150, 1135), arm_l=(cx - 105, 1010 + wave))
    elif kind == "customer":
        cx = int(895 + (1 - p) * 300)
        reach = ease((lt - 0.5) / 0.6)
        customer(frame, cx, 1478, 0.60, lt,
                 mood="happy_closed" if lt > 1.1 else "happy",
                 arm_l=(cx - 90 - reach * 80, 1160), arm_r=(cx + 82, 1245))


def render_visual():
    panels = {}
    captions = {}
    for src, panel, count, caption, *_ in SEGMENTS:
        panels[(src, panel)] = panel_image(src, panel, count)
        captions[caption] = Image.open(os.path.join(O, caption + ".png")).convert("RGBA")
    badge = Image.open(os.path.join(O, "logo-badge-v6.png")).convert("RGBA")
    steam = Image.open(os.path.join(O, "steam-v6.png")).convert("RGBA")
    finale = Image.open(os.path.join(O, "finale-v6.jpg")).convert("RGBA")

    def segment_frame(idx, lt):
        src, panel, count, caption, dur, camera, character, _ = SEGMENTS[idx]
        frame = food_frame(panels[(src, panel)], count, camera, lt / dur, steam,
                           STARTS[idx] + lt)
        if character:
            draw_character(frame, character, lt, dur)
        # caption rises in quickly, then holds steady and readable
        rise = int((1 - ease(lt / 0.28)) * 46)
        frame.alpha_composite(captions[caption], (0, rise))
        frame.alpha_composite(badge)
        return frame

    visual = os.path.join(B, "build", "visual-v6.mp4")
    proc = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libx264", "-preset", "medium", "-crf", "17",
         "-pix_fmt", "yuv420p", visual],
        stdin=subprocess.PIPE)

    trans = 0.16  # fast smooth crossfade between scenes
    for idx, seg in enumerate(SEGMENTS):
        dur = seg[4]
        n = int(round(dur * FPS))
        for f in range(n):
            lt = f / FPS
            frame = segment_frame(idx, lt)
            if lt > dur - trans and idx + 1 < len(SEGMENTS):
                nxt = segment_frame(idx + 1, lt - (dur - trans))
                frame = Image.blend(frame, nxt, ease((lt - (dur - trans)) / trans))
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
        if kind == "crunch":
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
    return track


def music_track(voice_env):
    """Energetic original restaurant groove, ducked under the voice."""
    n = int(SR * TOTAL)
    tt = np.arange(n) / SR
    music = np.zeros(n)
    bpm = 126.0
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
    duck = 1.0 - 0.72 * voice_env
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
    music_path = os.path.join(B, "build", "audio", "music-v6-ducked.wav")
    write_wav(music_path, music)
    sfx = sfx_track()
    sfx_path = os.path.join(B, "build", "audio", "sfx-v6.wav")
    write_wav(sfx_path, sfx)

    out = os.path.join(B, "output", "dodo-ad-professional-preview-v6.mp4")
    # Voice plays at its generated natural pace: no atempo anywhere.
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", visual,
         "-i", os.path.join(A, "voice-v6-natural-male-150.mp3"),
         "-i", music_path, "-i", sfx_path,
         "-filter_complex",
         "[1:a]adelay=150|150,volume=1.30,highpass=f=70,"
         "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160,"
         "pan=stereo|c0=c0|c1=c0[voice];"
         "[2:a]volume=0.34[music];"
         "[3:a]volume=0.85[sfx];"
         "[voice][music][sfx]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
         "volume=1.32,alimiter=limit=0.89,aresample=48000[a]",
         "-map", "0:v", "-map", "[a]", "-t", f"{TOTAL:.3f}",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", out], check=True)
    print(out)


if __name__ == "__main__":
    main()
