# HOMABLE brand assets — the Heavy Outline logo: a house drawn as one heavy outline (walls and a steep gable),
# a centre line dropping from the apex, and HOMABLE set in Oswald 600 inside the walls. One flat colour throughout,
# black on light surfaces, white on dark. The wordmark is outlined to paths, so the logo never depends on a web font.
# Writes public/brand/*.svg and src/data/logo.json (geometry for the hero morph in src/story.js).
import os, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT=os.path.join(ROOT,'node_modules/@fontsource/oswald/files/oswald-latin-600-normal.woff2')
OUT=os.path.join(ROOT,'public/brand/')
INK='#141414'; PAPER='#F3F0E8'; WHITE='#FFFFFF'

VB=(240,188)                                   # logo units
SW=8.5                                         # the heavy outline
OUTLINE=[(5,182),(5,116),(120,8),(235,116),(235,182)]     # stroke centreline, closed
CLINE=[(120,8),(120,119)]                      # apex to just above the name
CAP=43.0; BASE=172.5; TEXT_W=204.0

def name_paths():
    f=TTFont(FONT); gs=f.getGlyphSet(); cmap=f.getBestCmap(); hm=f['hmtx']; cap=f['OS/2'].sCapHeight
    k=CAP/cap; adv=[hm[cmap[ord(c)]][0] for c in 'HOMABLE']; raw=sum(adv)
    track=(TEXT_W/k-raw)/6                      # spread to the inner width
    x=0; out=[]
    for c,a in zip('HOMABLE',adv):
        pen=SVGPathPen(gs); gs[cmap[ord(c)]].draw(pen); out.append((x,pen.getCommands())); x+=a+track
    x0=(VB[0]-TEXT_W)/2
    return f'<g transform="translate({x0:.2f} {BASE}) scale({k:.5f} {-k:.5f})">'+''.join(f'<path transform="translate({x:.1f} 0)" d="{d}"/>' for x,d in out)+'</g>'

def pts(p): return ' '.join(f'{x},{y}' for x,y in p)
def logo_body(color=INK, text=True):
    s=(f'<polygon points="{pts(OUTLINE)}" fill="none" stroke="{color}" stroke-width="{SW}" stroke-linejoin="miter" stroke-miterlimit="12"/>'
       f'<line x1="{CLINE[0][0]}" y1="{CLINE[0][1]}" x2="{CLINE[1][0]}" y2="{CLINE[1][1]}" stroke="{color}" stroke-width="{SW}"/>')
    if text: s+=f'<g fill="{color}">{name_paths()}</g>'
    return s
def logo(color=INK, height=120, extra=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 {VB[0]} {VB[1]}" height="{height}" width="{round(height*VB[0]/VB[1])}"{extra}>{logo_body(color)}</svg>'
def mark(color=INK, bg=None, size=64):       # the house alone, for icons: outline and centre line, no name
    g=f'<g transform="translate(7 11) scale(.208)">{logo_body(color,text=False).replace(f"stroke-width=\"{SW}\"","stroke-width=\"17\"")}</g>'
    r=f'<rect width="64" height="64" rx="14" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="{size}" height="{size}">{r}{g}</svg>'
# kept for tools that import it (build_index, film/preview pages)
def lockup(color=INK, **kw): return logo(color), VB[0]

if __name__=='__main__':
    open(OUT+'homable-logo.svg','w').write(logo(INK))
    open(OUT+'homable-logo-white.svg','w').write(logo(WHITE))
    open(OUT+'homable-mark.svg','w').write(mark(INK))
    open(OUT+'favicon.svg','w').write(mark(WHITE,bg=INK))
    json.dump(dict(vb=VB,sw=SW,outline=OUTLINE,cline=CLINE,text=name_paths()),open(os.path.join(ROOT,'src/data/logo.json'),'w'))
    print('ok')
