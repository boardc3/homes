# QC for a generated lot-film clip: downloads it, extracts every frame, scores how exactly it starts and lands on its stills
# (grey diff at 64x36 and edge agreement), measures camera drift on a locked region, and writes a contact sheet.
# usage: lotclip_qc.py NAME URL START_STILL END_STILL [x0,y0,x1,y1 of a region that must not move, as fractions]
import sys, os, subprocess, glob, json
import numpy as np, cv2
name, url, s0, s1 = sys.argv[1:5]
lock = [float(v) for v in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'lotwork'); mp4 = f'{D}/clips/{name}.mp4'; fd = f'{D}/frames/{name}'
os.makedirs(f'{D}/clips', exist_ok=True); os.makedirs(fd, exist_ok=True)
if not os.path.exists(mp4): subprocess.run(['curl', '-sS', '-o', mp4, url], check=True)
pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames,duration', '-of', 'json', mp4], capture_output=True, text=True).stdout)['streams'][0]
for f in glob.glob(fd + '/*.jpg'): os.remove(f)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp4, '-vf', 'scale=1920:1080:flags=lanczos', '-q:v', '2', fd + '/f%04d.jpg'], check=True)
fr = sorted(glob.glob(fd + '/*.jpg')); n = len(fr)
def g64(im): return cv2.resize(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (64, 36), interpolation=cv2.INTER_AREA).astype(np.float32)
def edges(im):
    g = cv2.GaussianBlur(cv2.cvtColor(cv2.resize(im, (480, 270), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.2)
    m = np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)); return m / (np.linalg.norm(m) + 1e-6)
def score(a, b): return float(np.abs(g64(a) - g64(b)).mean()), float((edges(a) * edges(b)).sum())
F0, F1 = cv2.imread(fr[0]), cv2.imread(fr[-1]); S0 = cv2.resize(cv2.imread(s0), (1920, 1080), interpolation=cv2.INTER_AREA); S1 = cv2.resize(cv2.imread(s1), (1920, 1080), interpolation=cv2.INTER_AREA)
d0, e0 = score(F0, S0); d1, e1 = score(F1, S1)
out = dict(name=name, size=f"{pr['width']}x{pr['height']}", fps=pr['r_frame_rate'], frames=n, start_diff=round(d0, 2), start_edge=round(e0, 3), end_diff=round(d1, 2), end_edge=round(e1, 3))
if lock:
    x0, y0, x1, y1 = int(lock[0] * 1920), int(lock[1] * 1080), int(lock[2] * 1920), int(lock[3] * 1080)
    ref = cv2.cvtColor(S1, cv2.COLOR_BGR2GRAY)[y0:y1, x0:x1].astype(np.float32); win = cv2.createHanningWindow((x1 - x0, y1 - y0), cv2.CV_32F); dr = []
    for f in fr[::3]:
        g = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2GRAY)[y0:y1, x0:x1].astype(np.float32); (dx, dy), _ = cv2.phaseCorrelate(ref, g, win); dr.append((dx, dy))
    dr = np.array(dr); out.update(drift_max=round(float(np.abs(dr).max()), 2), drift_end=[round(float(v), 2) for v in dr[-1]], drift_mid=[round(float(v), 2) for v in dr[len(dr) // 2]])
    mot = [float(np.abs(g64(cv2.imread(fr[i])) - g64(cv2.imread(fr[i - 6]))).mean()) for i in range(6, n, 12)]; out['motion'] = round(float(np.mean(mot)), 2)
json.dump(out, open(f'{D}/clips/{name}.json', 'w')); print(json.dumps(out))
idx = [0, n // 5, 2 * n // 5, 3 * n // 5, 4 * n // 5, n - 1]; W, H = 640, 360; sheet = np.zeros((2 * H, 4 * W, 3), np.uint8)
tiles = [S0] + [cv2.imread(fr[i]) for i in idx] + [S1]
for k, t in enumerate(tiles): sheet[(k // 4) * H:(k // 4 + 1) * H, (k % 4) * W:(k % 4 + 1) * W] = cv2.resize(t, (W, H), interpolation=cv2.INTER_AREA)
cv2.imwrite(f'{D}/clips/{name}_sheet.jpg', sheet, [cv2.IMWRITE_JPEG_QUALITY, 82])
