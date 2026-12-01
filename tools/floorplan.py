# Architectural floor plan (SVG) drawn straight from the built-out model: walls, glass, doors and swings,
# the 40 in. brick wall with its doorway and two walk-through arches, furniture to scale, labels, dimensions.
import json, math, os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BO=json.load(open(R+'/src/data/buildout.json')); D=json.load(open(R+'/src/data/model.json'))['dims']
XMIN,XMAX,YMIN,YMAX=D['xmin'],D['xmax'],D['ymin'],D['ymax']
Y=lambda y: YMAX-y
def box(it): xs=[p[0] for p in it['v']]; ys=[p[1] for p in it['v']]; zs=[p[2] for p in it['v']]; return min(xs),max(xs),min(ys),max(ys),min(zs),max(zs)
def rect(x0,x1,y0,y1,cls,extra=''): return f'<rect x="{x0:.1f}" y="{Y(y1):.1f}" width="{x1-x0:.1f}" height="{y1-y0:.1f}" class="{cls}"{extra}/>'
def ftin(i): f=int(i//12); n=round(i-12*f); f,n=(f+1,0) if n==12 else (f,n); return f"{f} ft {n} in." if n else f"{f} ft"
out=[]
PAD=70; VB=(XMIN-PAD, -PAD, XMAX-XMIN+2*PAD+40, YMAX-YMIN+2*PAD+30)
out.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB[0]} {VB[1]} {VB[2]} {VB[3]}" role="img" aria-label="Floor plan">')
out.append('''<defs><pattern id="brk" width="12" height="6" patternUnits="userSpaceOnUse"><rect width="12" height="6" fill="#9b3e2b"/><path d="M0 0H12M0 3H12M3 0V3M9 3V6" stroke="#c56a52" stroke-width=".7"/></pattern>
<pattern id="pav" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#e6e1d6"/><path d="M0 0H24V24" fill="none" stroke="#d3cdbf" stroke-width=".8"/></pattern>
<pattern id="stn" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#f6f3ec"/><path d="M0 0H24V24" fill="none" stroke="#e7e2d7" stroke-width=".7"/></pattern></defs>
<style>.dk{fill:url(#pav)}.fl{fill:url(#stn)}.gl{fill:#bcd8e6;stroke:#3d7fa0;stroke-width:.8}.wl{fill:#2b2d30}.sp{fill:url(#brk);stroke:#6d2a1c;stroke-width:1}
.fu{fill:#fff;stroke:#8a877f;stroke-width:1}.fu-rug{fill:#ece6d8;stroke:none}.fu-cab{fill:#3a3d42;stroke:#222}.fu-sofa{fill:#d9d4c8;stroke:#8a877f}
.sw{fill:none;stroke:#555;stroke-width:1}.lf{stroke:#222;stroke-width:2.4}.ar{fill:none;stroke:#6d2a1c;stroke-width:1.2;stroke-dasharray:5 4}
.cp{fill:none;stroke:#8a877f;stroke-width:1.1;stroke-dasharray:7 5}.dim{stroke:#14171a;stroke-width:1.2;fill:none}
.t{font-family:Fraunces,Georgia,serif;font-weight:600;fill:#14171a;text-anchor:middle}.s{font-family:ui-monospace,Menlo,monospace;fill:#5d6166;text-anchor:middle;letter-spacing:.04em}</style>''')
# deck and floors
out.append(rect(XMIN,XMAX,YMIN,YMAX,'dk'))
fl=[box(i) for i in BO if i['c']=='floor']
for b in fl: out.append(rect(b[0],b[1],b[2],b[3],'fl'))
# furniture (tops), skipping table legs and door leaves
FU={'rug':'fu-rug','sofa':'fu-sofa','table':'fu','cab':'fu-cab','bed':'fu','night':'fu'}
for k in ['rug','sofa','table','cab','bed','night']:
    for it in BO:
        if it['c']!=k: continue
        x0,x1,y0,y1,z0,z1=box(it)
        if k=='table' and (x1-x0<6 or y1-y0<6): continue
        if k=='cab' and z0>40: continue
        out.append(rect(x0,x1,y0,y1,FU[k]))
# glass and interior walls (below 80 in.)
for it in BO:
    x0,x1,y0,y1,z0,z1=box(it)
    if it['c']=='glass' and z0<80: out.append(rect(x0,x1,y0,y1,'gl'))
    if it['c']=='wall' and z0<80 and (x1-x0>1.5 and y1-y0>1.5): out.append(rect(x0,x1,y0,y1,'wl'))
# the brick wall: every run that reaches the deck (arches and doorway are the gaps between runs)
for it in BO:
    if it['c']!='spine': continue
    x0,x1,y0,y1,z0,z1=box(it)
    if z0<20: out.append(rect(x0,x1,y0,y1,'sp'))
# arches and the doorway: dashed overhead line across each opening
AW=D['archW']
for a0 in (297,-2-AW): out.append(rect(291,331,a0,a0+AW,'ar'))
out.append(rect(291,331,129.5,166.5,'ar'))
# patio canopy edge
out.append(f'<path d="M2 {Y(343.5):.1f} H291" class="cp"/>')
# doors: leaf drawn open with its swing
def swing(hx,hy,lx,ly,ex,ey,sweep):
    r=math.hypot(lx-hx,ly-hy)
    return f'<path d="M{ex} {Y(ey):.1f} A{r:.1f} {r:.1f} 0 0 {sweep} {lx} {Y(ly):.1f}" class="sw"/><line x1="{hx}" y1="{Y(hy):.1f}" x2="{lx}" y2="{Y(ly):.1f}" class="lf"/>'
out.append(f'<rect x="199" y="{Y(197):.1f}" width="42" height="2" fill="#f6f3ec"/>')            # front door opening
out.append(swing(199,196,199,154,241,196,0))                                                     # front door, swings in
for y in (124,127): pass
out.append(f'<rect x="382" y="{Y(127):.1f}" width="36" height="3" fill="#f6f3ec"/><rect x="382" y="{Y(172):.1f}" width="36" height="3" fill="#f6f3ec"/>')
out.append(swing(418,124,418,88,382,124,1))                                                       # bedroom 1
out.append(swing(418,172,418,208,382,172,0))                                                      # bedroom 2
out.append(f'<rect x="439" y="{Y(166):.1f}" width="3" height="36" fill="#f6f3ec"/>')
out.append(swing(442,166,478,166,442,130,0))                                                      # bath
# labels
L=[(56,182,'LIVING','24 ft × 16 ft',16),(147,140,'DINING','',13),(226,60,'KITCHEN','',12),
   (147,262,'COVERED PATIO','',15),(472,52,'BEDROOM 1','16 ft × 10 ft 2 in.',14),(472,246,'BEDROOM 2','16 ft × 10 ft 1 in.',14),
   (380,151,'HALL','42 in.',12),(470,136,'BATH','',11)]
for x,y,t,s,fs in L:
    out.append(f'<text x="{x}" y="{Y(y):.1f}" class="t" font-size="{fs}">{t}</text>')
    if s: out.append(f'<text x="{x}" y="{Y(y)+15:.1f}" class="s" font-size="10">{s}</text>')
out.append(f'<text x="220" y="{Y(216):.1f}" class="s" font-size="10">FRONT DOOR</text>')
for a0,lab in ((297,'ARCH'),(-2-AW,'ARCH')):
    out.append(f'<text transform="translate({311:.1f},{Y(a0+AW/2):.1f}) rotate(-90)" class="s" font-size="9" fill="#fff" dy="3">{lab}</text>')
out.append(f'<text transform="translate({311:.1f},{Y(232):.1f}) rotate(-90)" class="s" font-size="9" dy="3" style="fill:#fbe9e2">40 IN. BRICK WALL</text>')
# dimensions, north arrow, scale
W=XMAX-XMIN; H=YMAX-YMIN; yb=Y(YMIN)+28; xr=XMAX+28
out.append(f'<g class="dim"><line x1="{XMIN}" y1="{yb}" x2="{XMAX}" y2="{yb}"/><line x1="{XMIN}" y1="{yb-8}" x2="{XMIN}" y2="{yb+8}"/><line x1="{XMAX}" y1="{yb-8}" x2="{XMAX}" y2="{yb+8}"/>'
           f'<line x1="{xr}" y1="{Y(YMAX)}" x2="{xr}" y2="{Y(YMIN)}"/><line x1="{xr-8}" y1="{Y(YMAX)}" x2="{xr+8}" y2="{Y(YMAX)}"/><line x1="{xr-8}" y1="{Y(YMIN)}" x2="{xr+8}" y2="{Y(YMIN)}"/></g>')
out.append(f'<text x="{(XMIN+XMAX)/2}" y="{yb-6}" class="s" font-size="13" style="fill:#14171a" paint-order="stroke" stroke="#fbfaf6" stroke-width="6">{ftin(W)}</text>')
out.append(f'<text transform="translate({xr-6},{(Y(YMAX)+Y(YMIN))/2}) rotate(-90)" class="s" font-size="13" style="fill:#14171a" paint-order="stroke" stroke="#fbfaf6" stroke-width="6">{ftin(H)}</text>')
out.append(f'<g transform="translate({XMIN+6},{Y(YMAX)-36})"><path d="M0 22 L7 0 L14 22 L7 17 Z" fill="#14171a"/><text x="7" y="36" class="t" font-size="12">N</text></g>')
out.append(f'<g transform="translate({XMIN+60},{Y(YMAX)-26})"><path d="M0 0H120" class="dim"/><path d="M0 -5V5M60 -4V4M120 -5V5" class="dim"/><text x="60" y="-8" class="s" font-size="10">10 ft</text></g>')
out.append('</svg>')
open(R+'/src/data/floorplan.svg','w').write(''.join(out)); print('floorplan.svg', VB)
