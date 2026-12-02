# Web assets for the site's lot section, from the frames tools/lotclip_qc.py extracted into lotwork/frames/:
#   public/media/homable-lot-{golden,home}-live-v1.mp4   the two living loops, made seamless (last K frames cross-faded into the first K)
# (The site's lot section no longer scrubs frame sequences: its camera moves are stills and transforms. The film uses the full clips.)
# usage: python3 tools/lotweb.py
import os, subprocess, shutil
import numpy as np, cv2
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FR = R + '/lotwork/frames/'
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
