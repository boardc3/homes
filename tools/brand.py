# GHC — Good House Co brand assets: the mark (the house end-on: living-wing roof rising to the brick feature wall with its
# walk-through arch, shed-roof bedroom wing, deck line), the "GHC" wordmark with "GOOD HOUSE CO" beneath,
# outlined from Fraunces so it never depends on a web font. Writes public/brand/*.svg.
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F=os.path.join(ROOT,'node_modules/@fontsource/fraunces/files/')
OUT=os.path.join(ROOT,'public/brand/')
INK='#14171A'; PAPER='#F3F0E8'; BRICK='#9B3E2B'; MUTE='#5D6166'; BRICK_L='#E3A08A'

def run(font_file, text, track=0):
    f=TTFont(font_file); gs=f.getGlyphSet(); cmap=f.getBestCmap(); hm=f['hmtx']
    out=[]; x=0
    for ch in text:
        if ch==' ': x+=hm[cmap[32]][0]+track; continue
        g=cmap[ord(ch)]; pen=SVGPathPen(gs); gs[g].draw(pen); out.append((x,pen.getCommands())); x+=hm[g][0]+track
    return out, x-track, f['OS/2'].sCapHeight

def mark(ink=INK, brick=BRICK, bg=None):
    s=[f'<rect width="64" height="64" rx="14" fill="{bg}"/>' if bg else '']
    s.append(f'<g fill="none" stroke="{ink}" stroke-width="3.6" stroke-linecap="square" stroke-linejoin="miter">'
             '<path d="M4.5 27.5 L30.5 17.5"/>'            # living wing: roof rising to the brick wall, level with the bedroom roof's high side
             '<path d="M8.5 26.1 V47.5"/>'                 # living glass line
             '<path d="M38.6 17.5 L59.5 27.5"/>'           # bedroom wing: shed roof, high at the wall
             '<path d="M55.5 25.6 V47.5"/>'                # bedroom glass line
             '<path d="M3 49.5 H61"/>'                     # the deck, all the way round
             '</g>')
    # the brick feature wall, with the walk-through arch at its foot
    s.append(f'<path d="M30.5 8.5 H38.6 V51.3 H36.5 V46.2 A1.95 1.95 0 0 0 32.6 46.2 V51.3 H30.5 Z" fill="{brick}"/>')
    return ''.join(s)
def svg(w,h,body,vb=None,extra=''): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb or f"0 0 {w} {h}"}" width="{w}" height="{h}"{extra}>{body}</svg>'

def wordmark(color=INK, sub=MUTE):
    big,bw,bcap=run(F+'fraunces-latin-600-normal.woff2','GHC',track=-8)
    sm,sw,scap=run(F+'fraunces-latin-600-normal.woff2','GOOD HOUSE CO',track=0)
    kb=27.0/bcap                     # GHC cap height = 27 units, baseline at y 40
    ks=6.6/scap                      # subtitle cap height 6.6 units, baseline on the deck line (y 49.5)
    Wb=bw*kb; Ws=sw*ks
    trk=(Wb-Ws)/(len('GOOD HOUSE CO')-1)/ks if Ws<Wb else 0     # letter-space the subtitle to the width of GHC
    sm,sw,_=run(F+'fraunces-latin-600-normal.woff2','GOOD HOUSE CO',track=trk); Ws=sw*ks
    g1=f'<g transform="translate(0 40) scale({kb:.5f} {-kb:.5f})" fill="{color}">'+''.join(f'<path transform="translate({x} 0)" d="{d}"/>' for x,d in big)+'</g>'
    g2=f'<g transform="translate(0.6 49.5) scale({ks:.5f} {-ks:.5f})" fill="{sub}">'+''.join(f'<path transform="translate({x} 0)" d="{d}"/>' for x,d in sm)+'</g>'
    return g1+g2, max(Wb,Ws)

def lockup(color=INK, sub=MUTE, mark_ink=None, brick=BRICK, height=120):
    wm,ww=wordmark(color,sub)
    W=64+15+ww+1; H=64
    body=f'<g>{mark(mark_ink or color, brick)}</g><g transform="translate(79 0)">{wm}</g>'
    return svg(round(W*height/H),height,body,vb=f"0 0 {W:.1f} {H}"), W

if __name__=='__main__':
    open(OUT+'ghc-mark.svg','w').write(svg(64,64,mark()))
    open(OUT+'ghc-mark-light.svg','w').write(svg(64,64,mark(ink=PAPER)))
    open(OUT+'favicon.svg','w').write(svg(64,64,mark(ink=PAPER,bg=INK)))
    lk,LW=lockup(); open(OUT+'ghc-logo.svg','w').write(lk)
    lk2,_=lockup(color=PAPER, sub='#C9C5B8', mark_ink=PAPER, brick=BRICK_L); open(OUT+'ghc-logo-light.svg','w').write(lk2)
    print('lockup width', round(LW,1))
