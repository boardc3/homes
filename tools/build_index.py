# Writes index.html from the template below, inlining the GHC lockup (outlined, so no font flash).
import os, re, sys, json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,R+'/tools')
from brand import lockup, INK, MUTE, PAPER
d=json.load(open(R+'/src/data/model.json'))['dims']
def inline(svg, cls, label='GHC, Good House Co'):
    svg=re.sub(r' width="\d+" height="\d+"','',svg,count=1)
    return svg.replace('<svg ',f'<svg class="{cls}" role="img" aria-label="{label}" ',1)
LOGO,_=lockup()
T=open(R+'/tools/index.template.html').read()
T=T.replace('{{LOGO_HDR}}',inline(LOGO,'logo')).replace('{{LOGO_HERO}}',inline(LOGO,'hero-logo')).replace('{{LOGO_FOOT}}',inline(LOGO,'foot-logo'))
open(R+'/index.html','w').write(T); print('index.html', len(T))
