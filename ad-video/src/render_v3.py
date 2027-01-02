"""Render Dodo ad v3: revised script, exact attached logo, ZIP food photos."""
import os
import subprocess
import wave

import numpy as np

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(B, "assets")
F = os.path.join(A, "food-zip")
O = os.path.join(B, "build", "overlays")
S = os.path.join(B, "build", "segments-v3")
os.makedirs(S, exist_ok=True)
os.makedirs(os.path.join(B, "build", "audio"), exist_ok=True)
os.makedirs(os.path.join(B, "output"), exist_ok=True)

FPS = 30
XFADE = 0.15
BADGE = os.path.join(O, "logo-badge-v3.png")


def run(cmd):
    print(" ".join(cmd))
    subprocess.run(cmd, check=True)


def still(inp, overlays, out, dur, zoom=0.00055):
    frames = int(round(dur * FPS))
    vf = (
        "[0:v]scale=1620:2880:force_original_aspect_ratio=increase,crop=1620:2880,"
        f"zoompan=z='min(1+{zoom}*on,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
        f":d={frames}:s=1080x1920:fps={FPS},"
        "eq=saturation=1.09:contrast=1.045,unsharp=5:5:0.45[base]"
    )
    inputs = ["-loop", "1", "-i", inp]
    last = "base"
    for i, overlay in enumerate(overlays, start=1):
        inputs += ["-loop", "1", "-i", overlay]
        vf += f";[{last}][{i}:v]overlay=0:0[v{i}]"
        last = f"v{i}"
    vf += f";[{last}]format=yuv420p[v]"
    run(["ffmpeg", "-y", "-v", "error", *inputs,
         "-filter_complex", vf, "-map", "[v]", "-t", str(dur), "-r", str(FPS),
         "-c:v", "libx264", "-preset", "medium", "-crf", "18",
         "-pix_fmt", "yuv420p", out])


def food(name):
    return os.path.join(F, name)


# 1) Hook: real-food video close-up (cheesy baked dish / sandwich area).
run(["ffmpeg", "-y", "-v", "error",
     "-ss", "10.8", "-t", "3.8", "-i", os.path.join(A, "opening.mp4"),
     "-loop", "1", "-i", os.path.join(O, "cap3-hook.png"),
     "-loop", "1", "-i", BADGE,
     "-filter_complex",
     "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,"
     f"fps={FPS},eq=saturation=1.10:contrast=1.05,unsharp=5:5:0.5[base];"
     "[base][1:v]overlay=0:0[v1];[v1][2:v]overlay=0:0,format=yuv420p[v]",
     "-map", "[v]", "-t", "3.8", "-r", str(FPS),
     "-c:v", "libx264", "-preset", "medium", "-crf", "18",
     "-pix_fmt", "yuv420p", os.path.join(S, "01-hook.mp4")])

# 2) Secret: Syrian potato wrap + exact logo reveal, mozzarella burger, mozzarella.
still(food("07 - بطاطس سوري - سندوتشات فرنساوي.jpg"),
      [os.path.join(O, "cap3-secret.png"), os.path.join(O, "logo-reveal-v3.png"),
       os.path.join(O, "secret-syrian.png")],
      os.path.join(S, "02-secret-syrian.mp4"), 1.9, 0.0007)
still(food("10 - برجر محشي موتزاريلا - سندوتشات فرنساوي.jpg"),
      [os.path.join(O, "cap3-secret.png"), os.path.join(O, "secret-burger.png"), BADGE],
      os.path.join(S, "03-secret-burger.mp4"), 1.9, 0.0007)
still(food("55 - موتزاريلا - الإضافات.jpg"),
      [os.path.join(O, "cap3-secret.png"), os.path.join(O, "secret-mozzarella.png"), BADGE],
      os.path.join(S, "04-secret-mozzarella.mp4"), 1.9, 0.0007)

# 3) Variety from the ZIP: tajines, grills, crepes, meals, desserts.
variety = [
    "23 - طاجن فراخ بالموتزاريلا - الطواجن والمتبل.jpg",
    "44 - نص كفتة بلدي - المشويات.jpg",
    "47 - شاورما فراخ - الكريبات.jpg",
    "61 - 2 قطعة بانيه ورز وسلطة وعيش - الوجبات.jpg",
    "51 - كيك شوكولاتة - الحلويات.jpg",
]
for i, fn in enumerate(variety):
    still(food(fn),
          [os.path.join(O, "cap3-variety.png"), os.path.join(O, f"variety3-{i}.png"), BADGE],
          os.path.join(S, f"05-variety-{i}.mp4"), 1.1, 0.0011)

# 4) Clean packaging, then ordering on the phone (menu + checkout).
still(os.path.join(A, "packaging-gloves.webp"),
      [os.path.join(O, "cap3-order.png"), os.path.join(O, "trust-pills.png"), BADGE],
      os.path.join(S, "06-packaging.mp4"), 2.4, 0.0004)
still(os.path.join(O, "phone-menu.jpg"),
      [],
      os.path.join(S, "07-phone-menu.mp4"), 1.8, 0.0003)
still(os.path.join(O, "phone-checkout.jpg"),
      [],
      os.path.join(S, "08-phone-checkout.mp4"), 1.8, 0.0003)

# 5) Finale: exact attached logo, hours, WhatsApp and menu URL.
still(os.path.join(O, "finale-v3.jpg"), [], os.path.join(S, "09-finale.mp4"), 3.6, 0.0003)

parts = ["01-hook.mp4", "02-secret-syrian.mp4", "03-secret-burger.mp4",
         "04-secret-mozzarella.mp4"] \
    + [f"05-variety-{i}.mp4" for i in range(5)] \
    + ["06-packaging.mp4", "07-phone-menu.mp4", "08-phone-checkout.mp4", "09-finale.mp4"]
durations = [3.8, 1.9, 1.9, 1.9] + [1.1] * 5 + [2.4, 1.8, 1.8, 3.6]

inputs = []
for p in parts:
    inputs += ["-i", os.path.join(S, p)]
filters = []
offset = durations[0] - XFADE
filters.append(f"[0:v][1:v]xfade=transition=fade:duration={XFADE}:offset={offset:.3f}[x1]")
elapsed = durations[0] + durations[1] - XFADE
for i in range(2, len(parts)):
    offset = elapsed - XFADE
    filters.append(
        f"[x{i - 1}][{i}:v]xfade=transition=fade:duration={XFADE}:offset={offset:.3f}[x{i}]")
    elapsed += durations[i] - XFADE
filters.append(f"[x{len(parts) - 1}]format=yuv420p[v]")
total = elapsed
print(f"visual duration: {total:.2f}s")
run(["ffmpeg", "-y", "-v", "error", *inputs,
     "-filter_complex", ";".join(filters), "-map", "[v]",
     "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
     "-pix_fmt", "yuv420p", os.path.join(B, "build", "visual-v3.mp4")])

# Gentle original music bed, generated locally.
sr = 48000
dur = total
t = np.arange(int(sr * dur)) / sr
audio = np.zeros_like(t)
chords = [(220.00, 261.63, 329.63), (174.61, 220.00, 261.63),
          (196.00, 246.94, 293.66), (164.81, 196.00, 246.94)]
bar_len = dur / 6
for bar in range(6):
    chord = chords[bar % 4]
    start = bar * bar_len
    for j, freq in enumerate(chord):
        st = start + j * 0.5
        idx = (t >= st) & (t < st + bar_len - 0.3)
        tt = t[idx] - st
        env = (1 - np.exp(-tt * 8)) * np.exp(-tt * 0.8)
        audio[idx] += 0.16 * env * (np.sin(2 * np.pi * freq * tt)
                                     + 0.35 * np.sin(4 * np.pi * freq * tt)
                                     + 0.12 * np.sin(6 * np.pi * freq * tt))
    idx = (t >= start) & (t < start + bar_len - 0.2)
    tt = t[idx] - start
    audio[idx] += 0.10 * (1 - np.exp(-tt * 5)) * np.exp(-tt * 0.5) \
        * np.sin(2 * np.pi * (chord[0] / 2) * tt)
audio *= 0.55 / np.max(np.abs(audio))
stereo = np.column_stack([audio, np.roll(audio, 240)])
music_path = os.path.join(B, "build", "audio", "music-v3.wav")
with wave.open(music_path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((np.clip(stereo, -1, 1) * 32767).astype("<i2").tobytes())

out = os.path.join(B, "output", "dodo-ad-professional-preview-v3.mp4")
run(["ffmpeg", "-y", "-v", "error",
     "-i", os.path.join(B, "build", "visual-v3.mp4"),
     "-i", os.path.join(A, "voice-v3.mp3"),
     "-i", music_path,
     "-filter_complex",
     "[1:a]atempo=1.07,adelay=200|200,volume=1.35,highpass=f=70,"
     "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160[voice];"
     f"[2:a]volume=0.16,afade=t=in:st=0:d=0.6,afade=t=out:st={total - 1.2:.2f}:d=1.2[music];"
     "[voice][music]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,"
     "alimiter=limit=0.92,aresample=48000[a]",
     "-map", "0:v", "-map", "[a]", "-t", f"{total:.3f}",
     "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", out])
print(out)
