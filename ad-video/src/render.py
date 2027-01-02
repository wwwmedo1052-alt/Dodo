"""Render the Dodo ad v2: 23s vertical, crossfades, logo intro/finale.

Scene plan (effective starts after 0.18s crossfades):
  intro logo 0.0 | real food video 1.6 | packaging/trust 5.0 |
  six variety photos 8.6-13.7 | phone menu 14.6 | phone checkout 17.2 |
  finale logo/details 19.8-24.0
"""
import os
import subprocess
import wave

import numpy as np

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(B, "assets")
O = os.path.join(B, "build", "overlays")
S = os.path.join(B, "build", "segments-v2")
os.makedirs(S, exist_ok=True)
os.makedirs(os.path.join(B, "build", "audio"), exist_ok=True)
os.makedirs(os.path.join(B, "output"), exist_ok=True)

FPS = 30
XFADE = 0.18


def run(cmd):
    print(" ".join(cmd))
    subprocess.run(cmd, check=True)


def still(inp, overlays, out, dur, zoom=0.00045):
    """Slow zoom on a still, then stack transparent overlays in order."""
    frames = int(round(dur * FPS))
    vf = (
        "[0:v]scale=1620:2880:force_original_aspect_ratio=increase,crop=1620:2880,"
        f"zoompan=z='min(1+{zoom}*on,1.09)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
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


BADGE = os.path.join(O, "logo-badge.png")

# 1) Logo intro (designed scene, gentle zoom).
still(os.path.join(O, "intro.jpg"), [], os.path.join(S, "01-intro.mp4"), 1.8, 0.00035)

# 2) Real food video close-up with logo badge + detailed caption.
run(["ffmpeg", "-y", "-v", "error",
     "-ss", "9.6", "-t", "3.6", "-i", os.path.join(A, "opening.mp4"),
     "-loop", "1", "-i", os.path.join(O, "cap1.png"),
     "-loop", "1", "-i", BADGE,
     "-filter_complex",
     "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,"
     f"fps={FPS},eq=saturation=1.10:contrast=1.05,unsharp=5:5:0.5[base];"
     "[base][1:v]overlay=0:0[v1];[v1][2:v]overlay=0:0,format=yuv420p[v]",
     "-map", "[v]", "-t", "3.6", "-r", str(FPS),
     "-c:v", "libx264", "-preset", "medium", "-crf", "18",
     "-pix_fmt", "yuv420p", os.path.join(S, "02-opening.mp4")])

# 3) Packaging / trust scene with detail pills.
still(os.path.join(A, "packaging-gloves.webp"),
      [os.path.join(O, "cap2.png"), os.path.join(O, "trust-pills.png"), BADGE],
      os.path.join(S, "03-packaging.mp4"), 3.7, 0.0004)

# 4) Six real-food variety photos, one detailed caption each.
variety = ["menu-02.jpg", "menu-01.jpg", "menu-10.jpg",
           "menu-05.jpg", "menu-06-crop.jpg", "menu-08.jpg"]
for i, fn in enumerate(variety):
    still(os.path.join(A, fn),
          [os.path.join(O, f"variety{i}.png"), BADGE],
          os.path.join(S, f"04-variety-{i}.mp4"), 1.0, 0.0011)

# 5) Ordering steps on a detailed phone mock-up (menu, then checkout).
still(os.path.join(O, "phone-menu.jpg"), [], os.path.join(S, "05-phone-menu.mp4"), 2.8, 0.0003)
still(os.path.join(O, "phone-checkout.jpg"), [], os.path.join(S, "06-phone-checkout.mp4"), 2.8, 0.0003)

# 6) Finale with logo, address, hours, WhatsApp and menu URL.
still(os.path.join(O, "finale.jpg"), [], os.path.join(S, "07-finale.mp4"), 4.28, 0.0003)

parts = ["01-intro.mp4", "02-opening.mp4", "03-packaging.mp4"] \
    + [f"04-variety-{i}.mp4" for i in range(6)] \
    + ["05-phone-menu.mp4", "06-phone-checkout.mp4", "07-finale.mp4"]
durations = [1.8, 3.6, 3.7] + [1.0] * 6 + [2.8, 2.8, 4.28]

# Crossfade chain (no black flashes between scenes).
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
     "-pix_fmt", "yuv420p", os.path.join(B, "build", "visual-v2.mp4")])

# Gentle original music bed, generated locally (warm chord arpeggio).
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
music_path = os.path.join(B, "build", "audio", "music-v2.wav")
with wave.open(music_path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((np.clip(stereo, -1, 1) * 32767).astype("<i2").tobytes())

# Final mix: existing Arabic voice, slightly slowed for a calmer pace,
# starting after the logo intro; music kept low underneath.
out = os.path.join(B, "output", "dodo-ad-professional-preview-v2.mp4")
run(["ffmpeg", "-y", "-v", "error",
     "-i", os.path.join(B, "build", "visual-v2.mp4"),
     "-i", os.path.join(A, "voice.mp3"),
     "-i", music_path,
     "-filter_complex",
     "[1:a]atempo=0.98,adelay=900|900,volume=1.35,highpass=f=70,"
     "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160[voice];"
     f"[2:a]volume=0.16,afade=t=in:st=0:d=0.6,afade=t=out:st={total - 1.2:.2f}:d=1.2[music];"
     "[voice][music]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,"
     "alimiter=limit=0.92,aresample=48000[a]",
     "-map", "0:v", "-map", "[a]", "-t", f"{total:.3f}",
     "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", out])
print(out)
