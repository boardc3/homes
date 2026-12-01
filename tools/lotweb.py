# Web assets for the site's lot section, from the frames tools/lotclip_qc.py extracted into lotwork/frames/:
#   public/media/lot-v1/{a1,a2,c}-{l,s}-NNN.webp   the three camera moves as scroll-scrubbed frame sequences (1120 and 640 wide)
#   public/media/homable-lot-{golden,home}-live-v1.mp4   the two living loops, made seamless (last K frames cross-faded into the first K)
# The frame counts must match WEB_SEQ in src/lotstory.js.  usage: python3 tools/lotweb.py
import os, subprocess, shutil
import numpy as np, cv2
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FR = R + '/lotwork/frames/'; OUT = R + '/public/media/lot-v1/'
SEQ = {'a1': ('A1b', 31), 'a2': ('A2b', 25), 'c': ('C4k', 41)}
SIZES = {'l': ((1120, 630), 56), 's': ((640, 360), 56)}
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
tot = {k: 0 for k in SIZES}
for key, (clip, n) in SEQ.items():
    for i in range(n):
        im = Image.open(f'{FR}{clip}/f{round(i * 120 / (n - 1)) + 1:04d}.jpg').convert('RGB')
        for sz, (wh, q) in SIZES.items():
            f = f'{OUT}{key}-{sz}-{i:03d}.webp'; im.resize(wh, Image.LANCZOS).save(f, 'WEBP', quality=q, method=6); tot[sz] += os.path.getsize(f)
print('sequences:', {k: f'{v / 1e6:.1f} MB' for k, v in tot.items()}, 'frames', sum(n for _, n in SEQ.values()))
N, K = 120, 14; L = N - K
for name, clip, crf in (('golden', 'Bb', 25), ('home', 'D4k', 24)):
    tmp = f'/tmp/lotloop_{name}'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    rd = lambda i: cv2.imread(f'{FR}{clip}/f{i + 1:04d}.jpg').astype(np.float32)
    for t in range(L):
        fr = rd(t)
        if t < K: a = (t + 1) / (K + 1); fr = rd(t + L) * (1 - a) + fr * a
        cv2.imwrite(f'{tmp}/f{t:04d}.jpg', np.clip(fr, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 96])
    out = f'{R}/public/media/homable-lot-{name}-live-v1.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-i', f'{tmp}/f%04d.jpg', '-vf', 'scale=1600:900:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf),
                    '-maxrate', '5M', '-bufsize', '10M', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-an', '-movflags', '+faststart', out], check=True)
    print(os.path.basename(out), f'{os.path.getsize(out) / 1e6:.1f} MB', f'{L / 24:.2f} s')
