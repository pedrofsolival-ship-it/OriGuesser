from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import uharfbuzz as hb, io
f=TTFont('fontsrc/archivo.ttf'); inst=instantiateVariableFont(f,{'wght':800,'wdth':100}); buf=io.BytesIO(); inst.save(buf); data=buf.getvalue()
face=hb.Face(data); font=hb.Font(face); upem=face.upem
gs=inst.getGlyphSet(); order=inst.getGlyphOrder()
def shape(text):
    b=hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(font,b,{'kern':True,'liga':True})
    return b.glyph_infos,b.glyph_positions
def paths(text,size,x0,base,track=-0.02):
    infos,pos=shape(text); s=size/upem; x=x0; out=[]
    for i,p in zip(infos,pos):
        pen=SVGPathPen(gs); tp=TransformPen(pen,(s,0,0,-s,x+p.x_offset*s,base-p.y_offset*s)); gs[order[i.codepoint]].draw(tp)
        out.append(pen.getCommands()); x+=p.x_advance*s+track*size
    return ' '.join(out), x
SYM=lambda o,fr,w,t: f'<path d="M{o} {o}h{t}v{t}H{o}z" fill="{fr}"/>{"" if w is None else f"<path d=\"M{o+4*t/38} {o+4*t/38}h{30*t/38}v{30*t/38}H{o+4*t/38}z\" fill=\"{w}\"/>"}<path d="M{o+34*t/38} {o+4*t/38}v{30*t/38}H{o+4*t/38}z" fill="{t and fr if w is None else "#FF6A13"}"/>'
def sym(x,y,t,frame='#111111',white='#FFFFFF',orange='#FF6A13'):
    k=t/38
    s=f'<path d="M{x} {y}h{t}v{t}H{x}z" fill="{frame}"/>'
    if white: s+=f'<path d="M{x+4*k:.2f} {y+4*k:.2f}h{30*k:.2f}v{30*k:.2f}H{x+4*k:.2f}z" fill="{white}"/>'
    else: s=f'<path d="M{x} {y}h{t}v{t}H{x}z M{x+4*k:.2f} {y+4*k:.2f}v{30*k:.2f}h{30*k:.2f}v-{30*k:.2f}z" fill="{frame}" fill-rule="evenodd"/>'
    s+=f'<path d="M{x+34*k:.2f} {y+4*k:.2f}v{30*k:.2f}H{x+4*k:.2f}z" fill="{orange}"/>'
    return s
def lockup(name,ori,gue,frame,white,orange,bg=None,title='OriGuesser'):
    size=100; t=88; gap=26
    p1,x1=paths('Ori',size,t+gap,86); p2,x2=paths('Guesser',size,x1,86)
    W=round(x2+2); H=100
    bgr=f'<rect width="{W}" height="{H}" fill="{bg}"/>' if bg else ''
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="{title}"><title>{title}</title>{bgr}{sym(0,6,t,frame,white,orange)}<path d="{p1}" fill="{ori}"/><path d="{p2}" fill="{gue}"/></svg>'
    open(f'export/logo/{name}.svg','w').write(svg); return W
print(lockup('origuesser-principal-claro','#111111','#C2410C','#111111','#FFFFFF','#FF6A13'))
lockup('origuesser-principal-escuro','#F5F4F0','#FF7A3D','#F5F4F0','#FFFFFF','#FF6A13')
lockup('origuesser-mono-preto','#111111','#111111','#111111',None,'#111111')
lockup('origuesser-mono-branco','#FFFFFF','#FFFFFF','#FFFFFF',None,'#FFFFFF')
def single(name,inner,vb=48,title='OriGuesser'):
    open(name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vb} {vb}" role="img" aria-label="{title}"><title>{title}</title>{inner}</svg>')
single('export/logo/origuesser-simbolo.svg',sym(5,5,38))
single('export/logo/origuesser-simbolo-mono-preto.svg',sym(5,5,38,'#111111',None,'#111111'))
single('export/logo/origuesser-simbolo-mono-branco.svg',sym(5,5,38,'#FFFFFF',None,'#FFFFFF'))
# favicon: moldura mais grossa (6/48) para 16 px
fav=f'<path d="M3 3h42v42H3z" fill="#111111"/><path d="M9 9h30v30H9z" fill="#FFFFFF"/><path d="M39 9v30H9z" fill="#FF6A13"/>'
single('export/icons/favicon.svg',fav)
single('export/icons/icon-512.svg',f'<rect width="512" height="512" fill="#111111"/>'+sym(86,86,340,'#FFFFFF','#FFFFFF','#FF6A13'),512)
single('export/icons/icon-maskable-512.svg',f'<rect width="512" height="512" fill="#111111"/>'+sym(120,120,272,'#FFFFFF','#FFFFFF','#FF6A13'),512)
