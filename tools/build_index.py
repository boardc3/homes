# Writes index.html from tools/index.template.html, inlining the HOMABLE logo (outlined, so no font flash) and the hero morph overlay.
# Also writes lotfilm.html, the recording page for the lot film: the site's own lot section on one screen, with the white logo over it.
import os, re, sys, json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,R+'/tools')
from brand import logo, name_paths, INK, WHITE, VB, SW, OUTLINE, CLINE
d=json.load(open(R+'/src/data/model.json'))['dims']
def inline(svg, cls, label='HOMABLE'):
    svg=re.sub(r' width="\d+" height="\d+"','',svg,count=1)
    return svg.replace('<svg ',f'<svg class="{cls}" role="img" aria-label="{label}" ',1)
LOGO=logo(INK)
pts=' '.join(f'{x},{y}' for x,y in OUTLINE)
MORPH=(f'<svg id="morph" aria-hidden="true"><polygon id="mo-out" points="{pts}" fill="none" stroke="{INK}" stroke-linejoin="miter" stroke-miterlimit="12"/>'
       f'<line id="mo-line" stroke="{INK}"/><g id="mo-text" fill="{INK}">{name_paths()}</g></svg>')
T=open(R+'/tools/index.template.html').read()
T=T.replace('{{LOGO_HDR}}',inline(LOGO,'logo')).replace('{{MORPH}}',MORPH).replace('{{LOGO_FOOT}}',inline(LOGO,'foot-logo'))
open(R+'/index.html','w').write(T); print('index.html', len(T))

LOT=T[T.index('<!--lot:start-->'):T.index('<!--lot:end-->')].replace(' loading="lazy"','')
WM=re.sub(r' height="\d+" width="\d+"','',logo(WHITE),count=1).replace('<svg ','<svg class="lot-wm" aria-hidden="true" ',1)
open(R+'/lotfilm.html','w').write('<!doctype html><html lang="en" class="lot-film"><head><meta charset="utf-8"><title>HOMABLE lot film (recording page)</title><meta name="robots" content="noindex"></head><body>\n'
  +LOT+'\n'+WM+'\n<script type="module" src="/src/lotfilm.js"></script></body></html>\n'); print('lotfilm.html')
