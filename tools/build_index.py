# Writes index.html from tools/index.template.html, inlining the HOMABLE logo (outlined, so no font flash) and the hero morph overlay.
import os, re, sys, json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,R+'/tools')
from brand import logo, name_paths, INK, VB, SW, OUTLINE, CLINE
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
