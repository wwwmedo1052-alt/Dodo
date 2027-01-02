"""Render Dodo ad v4: generated scenes matched line-by-line to the script.

Mohamed rejected v3's ZIP photos and asked for pictures/videos made for the
words. Video generation is unavailable for this account/region, so each
spoken line got a generated photorealistic scene (assets/gen-v4/), animated
with camera movement, rising steam and glow flicker in FFmpeg. Arabic
captions, the exact attached logo badge/finale, voice and music are added
locally. No ZIP food photos are used.
"""
import os
import subprocess
import wave

import numpy as np

B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(B, "assets")
G = os.path.join(A, "gen-v4")
O = os.path.join(B, "build", "overlays-v4")
S = os.path.join(B, "build", "segments-v4")
os.makedirs(S, exist_ok=True)
os.makedirs(os.path.join(B, "build", "audio"), exist_ok=True)
os.makedirs(os.path.join(B, "output"), exist_ok=True)

FPS = 30
XFADE = 0.15
HOOK = "media-generation-vertical-9-16-photorealistic-f-0-cfa59106-6b93-42d1-9d9d-fcb03ed3b263.webp"
SECRET = "media-generation-one-vertical-9-16-photorealist-0-cf2d6707-7a08-4f73-aa7d-260436bbd7cd.webp"
VARIETY = "media-generation-one-vertical-9-16-photorealist-0-35fd7f67-d723-4ce4-ba4d-569da254b433.webp"
ORDER = "media-generation-one-vertical-9-16-photorealist-0-7b3cdccb-50bb-4687-8bfd-4f4066fdf1fc.webp"

# (source, panel_index, panel_count, caption, duration, effect)
# panel_count 1 = full-frame generated scene; otherwise crop that stacked panel.
SEGMENTS = [
    (HOOK, 0, 1, "cap4-hook", 3.8, "steam"),        # tired man, first bite, cheese pull
    (SECRET, 0, 3, "cap4-french", 1.8, "steam"),    # French sandwich pulled apart
    (SECRET, 1, 3, "cap4-syrian", 1.8, "steam"),    # Syrian potato wrap
    (SECRET, 2, 3, "cap4-mozzarella", 1.8, "steam"),  # mozzarella pull
    (VARIETY, 0, 3, "cap4-tajine", 1.6, "steam"),   # bubbling tajine
    (VARIETY, 1, 3, "cap4-grills", 1.6, "flame"),   # grills over flame
    (VARIETY, 2, 3, "cap4-variety", 1.6, "none"),   # variety table
    (ORDER, 0, 4, "cap4-steam", 1.6, "steam"),      # steaming dish, fork bite
    (ORDER, 1, 4, "cap4-pack", 1.8, "none"),        # gloved clean packing
    (ORDER, 2, 4, "cap4-phone", 1.8, "none"),       # phone menu tap, blank screen
    (ORDER, 3, 4, "cap4-door", 1.6, "steam"),       # delivery at the door
]
FINALE_DUR = 3.1
GEN_DUR = sum(s[4] for s in SEGMENTS)
TOTAL = GEN_DUR + FINALE_DUR - XFADE * len(SEGMENTS)


def run(cmd):
    print(" ".join(cmd))
    subprocess.run(cmd, check=True)


def segment(i, src, panel, count, caption, dur, effect):
    frames = int(round(dur * FPS))
    panel_h = 1920 // count
    y0 = panel * panel_h
    # Foreground panel height on the 1080x1920 canvas.
    fg_h = 1920 if count == 1 else (1080 if count == 3 else 920)
    fg_y = 0 if count == 1 else 300
    zoom = 0.00045 if count == 1 else 0.0009
    vf = (
        f"[0:v]split=2[bgin][fgin];"
        f"[bgin]crop=1080:{panel_h}:0:{y0},scale=1080:1920,"
        f"gblur=sigma=42,eq=brightness=-0.16:saturation=1.05[bg];"
        f"[fgin]crop=1080:{panel_h}:0:{y0},scale=1620:{int(fg_h * 1.5)},"
        f"zoompan=z='min(1+{zoom}*on,1.09)':x='iw/2-(iw/zoom/2)':"
        f"y='ih/2-(ih/zoom/2)':d={frames}:s=1080x{fg_h}:fps={FPS},"
        f"eq=saturation=1.09:contrast=1.045,unsharp=5:5:0.45[fg];"
        f"[bg][fg]overlay=0:{fg_y}[base]"
    )
    inputs = ["-loop", "1", "-i", os.path.join(G, src),
              "-loop", "1", "-i", os.path.join(O, caption + ".png"),
              "-loop", "1", "-i", os.path.join(O, "logo-badge-v4.png")]
    last = "base"
    if effect in ("steam", "flame"):
        inputs += ["-loop", "1", "-i", os.path.join(O, "steam.png")]
        # Steam sprite rises and loops; flame scenes get a warm flicker instead.
        vf += (f";[3:v]format=rgba,colorchannelmixer=aa=0.55[steam];"
               f"[{last}][steam]overlay=x='280+40*sin(t*1.7)':"
               f"y='{fg_y + fg_h - 620}-mod(t*260,560)'[vsteam]")
        last = "vsteam"
        if effect == "flame":
            vf += f";[{last}]eq=brightness='0.035*sin(t*23)+0.02*sin(t*41)':eval=frame[vflame]"
            last = "vflame"
    vf += f";[{last}][1:v]overlay=0:0[vcap];[vcap][2:v]overlay=0:0,format=yuv420p[v]"
    out = os.path.join(S, f"{i:02d}.mp4")
    run(["ffmpeg", "-y", "-v", "error", *inputs,
         "-filter_complex", vf, "-map", "[v]", "-t", str(dur), "-r", str(FPS),
         "-c:v", "libx264", "-preset", "medium", "-crf", "18",
         "-pix_fmt", "yuv420p", out])
    return out


parts = [segment(i, *seg) for i, seg in enumerate(SEGMENTS)]

# Finale: exact attached logo, address, hours, WhatsApp, menu URL.
frames = int(round(FINALE_DUR * FPS))
finale = os.path.join(S, "finale.mp4")
run(["ffmpeg", "-y", "-v", "error",
     "-loop", "1", "-i", os.path.join(O, "finale-v4.jpg"),
     "-filter_complex",
     f"[0:v]scale=1620:2880,zoompan=z='min(1+0.00035*on,1.05)'"
     f":x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={FPS},"
     "format=yuv420p[v]",
     "-map", "[v]", "-t", str(FINALE_DUR), "-r", str(FPS),
     "-c:v", "libx264", "-preset", "medium", "-crf", "18",
     "-pix_fmt", "yuv420p", finale])
parts.append(finale)
durations = [s[4] for s in SEGMENTS] + [FINALE_DUR]

inputs = []
for p in parts:
    inputs += ["-i", p]
filters = []
elapsed = durations[0]
for i in range(1, len(parts)):
    offset = elapsed - XFADE
    src = "0:v" if i == 1 else f"x{i - 1}"
    filters.append(
        f"[{src}][{i}:v]xfade=transition=fade:duration={XFADE}:offset={offset:.3f}[x{i}]")
    elapsed += durations[i] - XFADE
filters.append(f"[x{len(parts) - 1}]format=yuv420p[v]")
total = elapsed
print(f"visual duration: {total:.2f}s")
visual = os.path.join(B, "build", "visual-v4.mp4")
run(["ffmpeg", "-y", "-v", "error", *inputs,
     "-filter_complex", ";".join(filters), "-map", "[v]",
     "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
     "-pix_fmt", "yuv420p", visual])

# Gentle original music bed, generated locally.
sr = 48000
t = np.arange(int(sr * total)) / sr
audio = np.zeros_like(t)
chords = [(220.00, 261.63, 329.63), (174.61, 220.00, 261.63),
          (196.00, 246.94, 293.66), (164.81, 196.00, 246.94)]
bar_len = total / 6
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
music_path = os.path.join(B, "build", "audio", "music-v4.wav")
with wave.open(music_path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((np.clip(stereo, -1, 1) * 32767).astype("<i2").tobytes())

out = os.path.join(B, "output", "dodo-ad-professional-preview-v4.mp4")
run(["ffmpeg", "-y", "-v", "error",
     "-i", visual,
     "-i", os.path.join(A, "voice-v3.mp3"),
     "-i", music_path,
     "-filter_complex",
     "[1:a]atempo=1.04,adelay=200|200,volume=1.35,highpass=f=70,"
     "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160[voice];"
     f"[2:a]volume=0.16,afade=t=in:st=0:d=0.6,afade=t=out:st={total - 1.2:.2f}:d=1.2[music];"
     "[voice][music]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,"
     "alimiter=limit=0.92,aresample=48000[a]",
     "-map", "0:v", "-map", "[a]", "-t", f"{total:.3f}",
     "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", out])
print(out)
