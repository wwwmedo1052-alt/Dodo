from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
import os, math
W,H=1080,1920
BASE=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=f'{BASE}/assets'; O=f'{BASE}/build/overlays'; os.makedirs(O,exist_ok=True)
GREEN=(5,54,38); GREEN2=(8,78,54); GOLD=(216,169,78); CREAM=(255,248,232); WHITE=(255,255,255)
FK='/usr/share/fonts/truetype/noto/NotoKufiArabic-ExtraBold.ttf'
FS='/usr/share/fonts/truetype/noto/NotoSansArabic-ExtraBold.ttf'
FSB='/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'
def font(p,s): return ImageFont.truetype(p,s)
def text(draw,xy,s,f,fill=WHITE,anchor='mm',stroke=0):
    draw.text(xy,s,font=f,fill=fill,anchor=anchor,direction='rtl',language='ar',stroke_width=stroke,stroke_fill=(0,0,0))
def caption(name,main,sub=None,y=1640):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    # bottom gradient
    for yy in range(1180,H):
        a=int(205*((yy-1180)/(H-1180))**1.35)
        d.line([(0,yy),(W,yy)],fill=(3,35,25,a))
    # gold rule
    d.rounded_rectangle((390,y-105,690,y-96),radius=5,fill=GOLD+(255,))
    text(d,(W//2,y),main,font(FK,64),CREAM)
    if sub: text(d,(W//2,y+82),sub,font(FSB,38),(235,226,205))
    im.save(f'{O}/{name}.png')
caption('cap1','أكل بيتي بطعم المطاعم','يشهي ويطمنك من أول لقمة')
caption('cap2','بيتحضر بعناية','وبيوصلك سخن على الباب')
caption('cap3','اختار اللي نفسك فيه','سندوتشات - مشويات - طواجن - كريبات')
caption('cap4','اطلب من المينيو في دقيقة','اختار أكلك وأكّد طلبك من موبايلك',y=1745)
# variety chips
for i,label in enumerate(['سندوتشات','مشويات','طواجن','كريبات','وجبات','حلويات']):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((690,92,1015,188),radius=48,fill=GREEN+(225,),outline=GOLD+(255,),width=3)
    text(d,(852,140),label,font(FK,44),CREAM)
    im.save(f'{O}/chip{i}.png')
# phone scene
bg=Image.open(f'{A}/menu-03.jpg').convert('RGB')
bg=ImageOps.fit(bg,(W,H)).filter(ImageFilter.GaussianBlur(18))
# darken
bg=Image.blend(bg,Image.new('RGB',(W,H),GREEN),0.38)
d=ImageDraw.Draw(bg,'RGBA')
# phone
px,py,pw,ph=245,120,590,1210
d.rounded_rectangle((px-14,py-14,px+pw+14,py+ph+14),radius=72,fill=(18,18,18,255))
d.rounded_rectangle((px,py,px+pw,py+ph),radius=58,fill=(250,247,238,255))
d.rounded_rectangle((px+205,py+18,px+385,py+48),radius=15,fill=(25,25,25,255))
# header
d.rounded_rectangle((px,py,pw+px,py+190),radius=58,fill=GREEN+(255,))
d.rectangle((px,py+130,px+pw,py+190),fill=GREEN+(255,))
logo=Image.open(f'{A}/logo.jpg').convert('RGB').resize((112,112))
mask=Image.new('L',(112,112),0); ImageDraw.Draw(mask).ellipse((0,0,112,112),fill=255)
bg.paste(logo,(px+430,py+48),mask)
text(d,(px+405,py+88),'مطبخ دودو',font(FK,43),CREAM,anchor='rm')
text(d,(px+405,py+140),'الأكل البيتي',font(FSB,29),(230,220,195),anchor='rm')
# food cards
cards=[('menu-01.jpg','مشويات'),('menu-05.jpg','كريبات'),('menu-10.jpg','طواجن'),('menu-08.jpg','حلويات')]
for i,(fn,label) in enumerate(cards):
    cx=px+35+(i%2)*270; cy=py+225+(i//2)*330
    d.rounded_rectangle((cx,cy,cx+250,cy+300),radius=28,fill=(255,255,255,255),outline=(225,218,200,255),width=2)
    im=ImageOps.fit(Image.open(f'{A}/{fn}').convert('RGB'),(250,205))
    # rounded top mask
    m=Image.new('L',(250,205),0); md=ImageDraw.Draw(m); md.rounded_rectangle((0,0,250,205),radius=28,fill=255); md.rectangle((0,150,250,205),fill=255)
    bg.paste(im,(cx,cy),m)
    text(d,(cx+125,cy+250),label,font(FSB,34),GREEN)
    d.ellipse((cx+28,cy+224,cx+76,cy+272),fill=GOLD+(255,))
    d.line((cx+40,cy+248,cx+64,cy+248),fill=GREEN+(255,),width=5); d.line((cx+52,cy+236,cx+52,cy+260),fill=GREEN+(255,),width=5)
# confirm button
by=py+925
d.rounded_rectangle((px+45,by,px+pw-45,by+92),radius=46,fill=GREEN2+(255,))
text(d,(px+pw//2,by+46),'تأكيد الطلب',font(FK,42),WHITE)
text(d,(px+pw//2,by+150),'الاسم - الموبايل - العنوان - الملاحظات',font(FSB,28),(90,90,90))
# steps under phone
steps=['افتح المينيو','اختار أكلك','أكّد الطلب']
for i,s in enumerate(steps):
    cx=875-i*335; cy=1435
    d.ellipse((cx-42,cy-42,cx+42,cy+42),fill=GOLD+(255,))
    text(d,(cx,cy),str(i+1),font(FSB,38),GREEN)
    text(d,(cx,cy+82),s,font(FSB,34),CREAM)
bg.save(f'{O}/phone-scene.jpg',quality=94)
# finale overlay
im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
for yy in range(900,H):
    a=int(248*((yy-900)/(H-900))**0.75)
    d.line([(0,yy),(W,yy)],fill=(4,45,31,a))
logo=Image.open(f'{A}/logo.jpg').convert('RGB').resize((360,360))
mask=Image.new('L',(360,360),0); ImageDraw.Draw(mask).ellipse((0,0,360,360),fill=255)
im.paste(logo,((W-360)//2,1035),mask)
text(d,(W//2,1465),'مطبخ دودو للأكل البيتي',font(FK,62),CREAM)
text(d,(W//2,1555),'سوهاج - من 2 الظهر لـ11 بالليل',font(FSB,43),(240,231,211))
# whatsapp pill
d.rounded_rectangle((205,1625,875,1745),radius=60,fill=GOLD+(255,))
text(d,(W//2,1685),'واتساب: 01128453664',font(FSB,52),GREEN)
text(d,(W//2,1815),'أكل يطمنك من أول لقمة',font(FK,42),CREAM)
im.save(f'{O}/finale.png')
print('overlays done')
