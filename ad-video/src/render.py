import subprocess, os, math, wave, struct
import numpy as np
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=f'{B}/assets'; O=f'{B}/build/overlays'; S=f'{B}/build/segments'; os.makedirs(S,exist_ok=True); os.makedirs(f'{B}/build/audio',exist_ok=True); os.makedirs(f'{B}/output',exist_ok=True)
def run(cmd):
    print(' '.join(cmd)); subprocess.run(cmd,check=True)
def still(inp,overlay,out,dur,zoom=0.00055,chip=None):
    frames=int(round(dur*30))
    vf=(f"[0:v]scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,"
        f"zoompan=z='min(1+{zoom}*on,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps=30,"
        f"eq=saturation=1.08:contrast=1.04,unsharp=5:5:0.45[base];")
    inputs=['-loop','1','-i',inp]
    if overlay:
        inputs+=['-loop','1','-i',overlay]
        vf+="[base][1:v]overlay=0:0"
        last='v1'
        if chip:
            inputs+=['-loop','1','-i',chip]
            vf+=f"[{last}];[{last}][2:v]overlay=0:0"
            last='v2'
        vf+=f"[{last}];[{last}]fade=t=in:st=0:d=0.12,fade=t=out:st={dur-0.12:.3f}:d=0.12,format=yuv420p[v]"
    else:
        vf+="[base]fade=t=in:st=0:d=0.12,format=yuv420p[v]"
    run(['ffmpeg','-y','-v','error',*inputs,'-filter_complex',vf,'-map','[v]','-t',str(dur),'-r','30','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',out])
# 1 opening real video 10.0-13.0
run(['ffmpeg','-y','-v','error','-ss','10.0','-t','3','-i',f'{A}/opening.mp4','-loop','1','-i',f'{O}/cap1.png','-filter_complex','[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,eq=saturation=1.10:contrast=1.05,unsharp=5:5:0.5[base];[base][1:v]overlay=0:0,fade=t=in:st=0:d=0.10,fade=t=out:st=2.88:d=0.12,format=yuv420p[v]','-map','[v]','-t','3','-r','30','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',f'{S}/01.mp4'])
# 2 gloves generated non-food
still(f'{A}/packaging-gloves.webp',f'{O}/cap2.png',f'{S}/02.mp4',4,0.00045)
# 3 variety six real images
variety=['menu-02.jpg','menu-01.jpg','menu-10.jpg','menu-05.jpg','menu-06-crop.jpg','menu-08.jpg']
for i,fn in enumerate(variety):
    still(f'{A}/{fn}',f'{O}/cap3.png',f'{S}/03-{i}.mp4',5/6,0.0011,chip=f'{O}/chip{i}.png')
# 4 phone designed scene
still(f'{O}/phone-scene.jpg',f'{O}/cap4.png',f'{S}/04.mp4',4,0.00035)
# 5 finale real chicken meal
still(f'{A}/finale-chicken.jpg',f'{O}/finale.png',f'{S}/05.mp4',4,0.00045)
# concat list
parts=['01.mp4','02.mp4']+[f'03-{i}.mp4' for i in range(6)]+['04.mp4','05.mp4']
with open(f'{B}/build/concat.txt','w') as f:
    for p in parts: f.write(f"file '{S}/{p}'\n")
run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',f'{B}/build/concat.txt','-c','copy',f'{B}/build/visual.mp4'])
# gentle original music: warm chord arpeggio, generated locally
sr=48000; dur=20.0; t=np.arange(int(sr*dur))/sr; audio=np.zeros_like(t)
chords=[(220.00,261.63,329.63),(174.61,220.00,261.63),(196.00,246.94,293.66),(164.81,196.00,246.94)]
for bar in range(5):
    chord=chords[bar%4]; start=bar*4.0
    for j,freq in enumerate(chord):
        st=start+j*0.5; idx=(t>=st)&(t<st+3.4); tt=t[idx]-st
        env=(1-np.exp(-tt*8))*np.exp(-tt*0.85)
        audio[idx]+=0.16*env*(np.sin(2*np.pi*freq*tt)+0.35*np.sin(4*np.pi*freq*tt)+0.12*np.sin(6*np.pi*freq*tt))
    # soft bass pulse
    st=start; idx=(t>=st)&(t<st+3.8); tt=t[idx]-st
    audio[idx]+=0.10*(1-np.exp(-tt*5))*np.exp(-tt*0.55)*np.sin(2*np.pi*(chord[0]/2)*tt)
audio*=0.55/np.max(np.abs(audio))
# stereo slight width
stereo=np.column_stack([audio,np.roll(audio,240)])
with wave.open(f'{B}/build/audio/music.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(stereo,-1,1)*32767).astype('<i2').tobytes())
# final mix: voice atempo to ~19.96s, music low, loudnorm-ish limiter
out=f'{B}/output/dodo-ad-professional-preview.mp4'
run(['ffmpeg','-y','-v','error','-i',f'{B}/build/visual.mp4','-i',f'{A}/voice.mp3','-i',f'{B}/build/audio/music.wav','-filter_complex',
'[1:a]atempo=1.07,adelay=120|120,volume=1.35,highpass=f=70,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160[voice];'
'[2:a]volume=0.16,afade=t=in:st=0:d=0.6,afade=t=out:st=18.8:d=1.2[music];'
'[voice][music]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.92,aresample=48000[a]',
'-map','0:v','-map','[a]','-t','20','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',out])
print(out)
