import json, os
exec(open('c.py').read().split('P={')[0])
MAP='/_blob/48d1905858f5d82b48ea91fcf79900f1'
ROOT='root/project'
HEAD='<!doctype html>\n<html lang="pt-PT">\n<head>\n<meta charset="utf-8">\n<title>{t}</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n'

# ---------- marks (contorno duplo: aresta escura + halo branco + núcleo) ----------
def pin(x,y,c,dot='#FFFFFF'):
    d=f"M{x} {y}c-2-6-11-12-11-21a11 11 0 1 1 22 0c0 9-9 15-11 21z"
    return (f'<path d="{d}" fill="#111" stroke="#111" stroke-width="7" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="#FFF" stroke="#FFF" stroke-width="4" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="{c}"/><circle cx="{x}" cy="{y-21}" r="4.5" fill="{dot}"/>')
def flag(x,y,c):
    # baliza: quadrado partido na diagonal, ponta inferior no ponto
    s=11
    return (f'<g transform="translate({x} {y-16}) rotate(45)"><rect x="-{s}" y="-{s}" width="{2*s}" height="{2*s}" fill="#FFF" stroke="#FFF" stroke-width="8" stroke-linejoin="round"/>'
            f'<rect x="-{s}" y="-{s}" width="{2*s}" height="{2*s}" fill="#FFF"/><path d="M{s} -{s}V{s}H-{s}Z" fill="{c}"/>'
            f'<rect x="-{s}" y="-{s}" width="{2*s}" height="{2*s}" fill="none" stroke="#111" stroke-width="2.5"/></g>'
            f'<circle cx="{x}" cy="{y}" r="4" fill="#111" stroke="#FFF" stroke-width="2"/>')
def ring(x,y,c,r=13,w=3.5,double=False,dot=True):
    o=(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#111" stroke-width="{w+6}"/>'
       f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#FFF" stroke-width="{w+3}"/>'
       f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{c}" stroke-width="{w}"/>')
    if double:
        o+=(f'<circle cx="{x}" cy="{y}" r="{r-7}" fill="none" stroke="#FFF" stroke-width="{w+2}"/>'
            f'<circle cx="{x}" cy="{y}" r="{r-7}" fill="none" stroke="{c}" stroke-width="{w-1}"/>')
    if dot: o+=f'<circle cx="{x}" cy="{y}" r="2.5" fill="{c}" stroke="#FFF" stroke-width="1.5"/>'
    return o
def line(x1,y1,x2,y2,c,dash=''):
    da=f' stroke-dasharray="{dash}"' if dash else ''
    return (f'<path d="M{x1} {y1}L{x2} {y2}" stroke="#111" stroke-width="8" stroke-linecap="round"/>'
            f'<path d="M{x1} {y1}L{x2} {y2}" stroke="#FFF" stroke-width="6" stroke-linecap="round"/>'
            f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{c}" stroke-width="3" stroke-linecap="round"{da}/>')

# ---------- directions ----------
D={}
D['A']=dict(
 name='Sobreimpressão', tag='Direção A',
 concept='O OriGuesser fala a língua da sobreimpressão: o púrpura com que se desenham os percursos por cima do mapa. A marca é o círculo de controlo; o palpite e o local correto aparecem como um percurso traçado à mão. Desportiva, condensada e técnica, sem ruído.',
 fonts='https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&display=swap',
 fH="'Barlow Condensed', sans-serif", fB="'Barlow', sans-serif", fN="'Barlow Condensed', sans-serif", hw=700, nw=600, up='uppercase', ls='0.02em',
 fHn='Barlow Condensed 700', fBn='Barlow 400/500/600', fNn='Barlow Condensed 600, algarismos tabulares',
 scale=[('Título 1',40,44),('Título 2',32,36),('Título 3',24,28),('Título 4',20,24),('Corpo',16,24),('Pequeno',14,20),('Legenda',12,16)], nscale='56 / 40 / 32 / 20 px',
 rS=6,rM=10,rL=16, btnUp=True, bw=1,
 L=dict(bg='#E7E2EA',s='#FFFFFF',r='#F6F2F7',t='#1C1520',m='#5E5466',p='#8A1F7E',op='#FFFFFF',sec='#3A3340',a='#00756B',b='#8E8596',ok='#1E7A3C',wa='#9A5800',er='#C0262D',inf='#1F5FB8'),
 K=dict(bg='#070508',s='#141016',r='#221B25',t='#F4EFF6',m='#B7ACBD',p='#E58AD6',op='#1C0A19',sec='#D9D0DE',a='#4CC9B8',b='#6E6375',ok='#62CC82',wa='#F0AA45',er='#FF8080',inf='#86B6FF'),
 mG='#A0249C', mT='#A0249C', mL='#A0249C',
 guess=lambda x,y: pin(x,y,'#A0249C'), target=lambda x,y: ring(x,y,'#A0249C',r=14), ln=lambda a,b,c,d: line(a,b,c,d,'#A0249C','7 6'),
 mDesc='Palpite: marcador em gota púrpura. Local correto: círculo de controlo púrpura (como num percurso). Linha: tracejado púrpura. Tudo com contorno duplo (aresta #111 de 1,5 px + halo branco de 1,5 a 3 px).',
 insp=[('As suas referências','Não foram indicadas (campo por preencher). Direção construída sem elas; ajusto quando as enviar.'),
       ('Tema externo','Nenhum indicado. Partida feita de raiz.'),
       ('Cartografia ISSprOM/ISOM','Cor de sobreimpressão púrpura (percursos), círculo de controlo, triângulo de partida e traço fino e rigoroso dos símbolos.'),
       ('Família de programas','O círculo de controlo funciona como símbolo-mãe: outros programas podem trocar o ponto central por outro sinal ISOM mantendo anel, púrpura e tipografia.')],
 risks=['Púrpura é a cor dos percursos: um atleta pode ler o palpite como um controlo. Mitigação: o palpite é uma gota preenchida e só o local correto usa o círculo.',
        'Púrpura sobre castanho e cinzento tem contraste baixo (1,2 a 1,7:1). Mitigação: contorno duplo obrigatório em todas as marcas.',
        'Tipo condensado em maiúsculas cansa em textos longos: reservado a títulos, botões e números.'],
)
D['B']=dict(
 name='Baliza', tag='Direção B',
 concept='A marca nasce da baliza de controlo: o quadrado partido na diagonal em branco e laranja que todos os orientistas procuram no terreno. Contraste máximo, preto e laranja, arestas retas e números em monoespaçado, como um cronómetro de prova.',
 fonts='https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@500;700&display=swap',
 fH="'Archivo', sans-serif", fB="'Atkinson Hyperlegible', sans-serif", fN="'JetBrains Mono', monospace", hw=800, nw=700, up='none', ls='-0.01em',
 fHn='Archivo 800', fBn='Atkinson Hyperlegible 400/700', fNn='JetBrains Mono 500/700',
 scale=[('Título 1',44,48),('Título 2',32,36),('Título 3',24,30),('Título 4',18,24),('Corpo',17,26),('Pequeno',15,22),('Legenda',13,18)], nscale='52 / 36 / 28 / 18 px',
 rS=0,rM=0,rL=0, btnUp=False, bw=2,
 L=dict(bg='#E4E2DC',s='#FFFFFF',r='#F3F2EF',t='#111111',m='#575550',p='#C2410C',op='#FFFFFF',sec='#111111',a='#FF6A13',b='#8A8780',ok='#1A7F37',wa='#8A5A00',er='#B91C1C',inf='#1D4ED8'),
 K=dict(bg='#000000',s='#0F0F0E',r='#1C1B19',t='#F5F4F0',m='#ABA89F',p='#FF7A3D',op='#111111',sec='#F5F4F0',a='#FF6A13',b='#6B6862',ok='#4ADE80',wa='#FBBF24',er='#F87171',inf='#7AA7FF'),
 mG='#FF6A13', mT='#111111', mL='#111111',
 guess=lambda x,y: flag(x,y,'#FF6A13'), target=lambda x,y: ring(x,y,'#111111',r=14,w=4), ln=lambda a,b,c,d: line(a,b,c,d,'#111111','2 6'),
 mDesc='Palpite: mini-baliza branca e laranja com aresta preta. Local correto: anel preto com halo branco. Linha: pontilhado preto com halo. Contorno duplo em tudo.',
 insp=[('As suas referências','Não foram indicadas. Direção construída sem elas.'),
       ('Tema externo','Nenhum indicado.'),
       ('Cartografia ISSprOM/ISOM','A baliza de controlo (prisma branco e laranja), o preto dos símbolos lineares e o rigor geométrico; números em monoespaçado como nos cartões de controlo eletrónicos.'),
       ('Família de programas','A baliza é universal na modalidade: cada programa futuro pode usar outra divisão da baliza ou outra cor de destaque, mantendo preto, quadrado e tipografia.')],
 risks=['Laranja aproxima-se do amarelo de terreno aberto (1,7:1). Mitigação: o laranja nunca aparece sozinho sobre o mapa; a baliza leva sempre aresta preta e halo branco.',
        'Preto do local correto pode confundir-se com edifícios e muros pretos. Mitigação: halo branco largo e ponto central; anel com 14 px de raio, maior do que qualquer símbolo pontual.',
        'Laranja vivo #FF6A13 não passa AA como texto em fundo claro: só gráfico; o texto usa #C2410C.',
        'A baliza é um objeto genérico da modalidade: protege-se pouco como marca registada.'],
)
D['C']=dict(
 name='Curvas de nível', tag='Direção C',
 concept='Calma e precisão de cartógrafo. A marca são curvas de nível que se fecham num cume: o lugar exato. Índigo profundo e coral sobre fundos frios, tipografia geométrica e generosa; pensada para leitura longa, estatísticas e uso por todas as idades.',
 fonts='https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&display=swap',
 fH="'Space Grotesk', sans-serif", fB="'Inter', sans-serif", fN="'IBM Plex Mono', monospace", hw=600, nw=600, up='none', ls='-0.01em',
 fHn='Space Grotesk 600', fBn='Inter 400/500/600', fNn='IBM Plex Mono 500/600',
 scale=[('Título 1',40,48),('Título 2',30,36),('Título 3',22,28),('Título 4',18,24),('Corpo',16,24),('Pequeno',14,20),('Legenda',12,16)], nscale='52 / 36 / 28 / 18 px',
 rS=10,rM=14,rL=24, btnUp=False, bw=1,
 L=dict(bg='#E3E4EE',s='#F7F7FB',r='#FFFFFF',t='#15172E',m='#555973',p='#2D2F9E',op='#FFFFFF',sec='#5A5FCF',a='#C2412A',b='#7E8199',ok='#1D7A45',wa='#8F5B00',er='#B4232F',inf='#1F63B5'),
 K=dict(bg='#05060F',s='#0E0F1F',r='#191B33',t='#ECEDF8',m='#A7AACA',p='#A3A6FF',op='#0E0F1F',sec='#C8CAFF',a='#FF8A6B',b='#5E6187',ok='#5BD08A',wa='#F2B347',er='#FF8A8F',inf='#7FB4FF'),
 mG='#3B3FE0', mT='#15172E', mL='#3B3FE0',
 guess=lambda x,y: pin(x,y,'#3B3FE0'), target=lambda x,y: ring(x,y,'#15172E',r=15,w=3.5,double=True), ln=lambda a,b,c,d: line(a,b,c,d,'#3B3FE0'),
 mDesc='Palpite: gota índigo vivo. Local correto: duas curvas fechadas (cume) em índigo escuro. Linha contínua índigo. Contorno duplo em tudo.',
 insp=[('As suas referências','Não foram indicadas. Direção construída sem elas.'),
       ('Tema externo','Nenhum indicado.'),
       ('Cartografia ISSprOM/ISOM','Curvas de nível e cume como metáfora do local exato; legibilidade e hierarquia de traço das normas, cores frias que não existem na paleta do mapa.'),
       ('Família de programas','As curvas de nível são um sistema gráfico extensível: cada programa futuro pode ter um relevo próprio (número e forma das curvas) com a mesma tipografia e o índigo como cor-mãe.')],
 risks=['Índigo vivo sobre azul de água (2,6:1) e verde (2,7:1) é fraco. Mitigação: contorno duplo; a aresta #111 dá 7:1 sobre ambos.',
        'Marca mais sóbria: menos energia desportiva do que A e B; depende da fotografia e dos números para dar emoção.',
        'Três curvas no símbolo enchem a 16 px: o favicon usa versão simplificada (uma curva e o ponto).'],
)

def sym(d, fg, bg=None, fav=False):
    if d=='A':
        return f'<circle cx="24" cy="24" r="16" fill="none" stroke="{fg}" stroke-width="7"/><circle cx="24" cy="24" r="5.5" fill="{fg}"/>'
    if d=='B':
        w = bg or '#FFFFFF'
        return f'<rect x="7" y="7" width="34" height="34" fill="{w}"/><path d="M41 7V41H7Z" fill="{fg}"/><rect x="7" y="7" width="34" height="34" fill="none" stroke="{fg if bg=="mono" else "#111"}" stroke-width="4"/>'.replace('fill="mono"','fill="none"')
    if d=='C':
        if fav: return f'<path d="M24 8c9 0 16 6 16 15s-7 17-17 17S8 33 8 24 15 8 24 8z" fill="none" stroke="{fg}" stroke-width="6"/><circle cx="24" cy="24" r="5.5" fill="{fg}"/>'
        return (f'<path d="M24 4c12 0 20 8 20 19s-9 21-21 21S4 35 4 24 12 4 24 4z" fill="none" stroke="{fg}" stroke-width="3.5"/>'
                f'<path d="M24 13c7 0 11 5 11 11s-5 12-12 12-10-6-10-12 4-11 11-11z" fill="none" stroke="{fg}" stroke-width="3.5"/><circle cx="24" cy="24" r="4" fill="{fg}"/>')

def svg(inner, size, label=None):
    a = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg width="{size}" height="{size}" viewBox="0 0 48 48" {a}>{inner}</svg>'

def word(c, d, col, pcol, size):
    if d=='A': return f'<span style="font-family:{c["fH"]};font-weight:700;font-size:{size}px;letter-spacing:0.01em;color:{col}"><span style="color:{pcol}">Ori</span>Guesser</span>'
    if d=='B': return f'<span style="font-family:{c["fH"]};font-weight:800;font-size:{size}px;letter-spacing:-0.02em;color:{col}">Ori<span style="color:{pcol}">Guesser</span></span>'
    return f'<span style="font-family:{c["fH"]};font-weight:600;font-size:{size}px;letter-spacing:-0.02em;color:{col}">ori<span style="color:{pcol}">guesser</span></span>'

def lockup(c,d,col,pcol,symfg,size=40,bg=None):
    return f'<div style="display:flex;align-items:center;gap:{size//4}px">{svg(sym(d,symfg,bg),size+8,"OriGuesser")}{word(c,d,col,pcol,size)}</div>'

def iconbg(d,c): return {'A':c['L']['p'],'B':'#111111','C':c['L']['p']}[d]
def iconfg(d,c): return {'A':'#FFFFFF','B':'#FF6A13','C':'#FFFFFF'}[d]

# ---------- Identidade ----------
def identidade(d):
    c=D[d]; L=c['L']; K=c['K']
    cardS=f'background:#FFFFFF;border:1px solid #D9D6DC;border-radius:{c["rM"]}px'
    lab='font-size:12px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#4A4650;margin:0'
    h2=f'font-family:{c["fH"]};font-weight:{c["hw"]};font-size:28px;line-height:32px;margin:0;color:#16131A;text-transform:{c["up"]};letter-spacing:{c["ls"]}'
    tile=lambda bg,inner,cap,fg='#4A4650',bd='#D9D6DC': f'<figure style="margin:0;display:flex;flex-direction:column;gap:8px"><div style="height:150px;background:{bg};border:1px solid {bd};border-radius:{c["rS"]}px;display:flex;align-items:center;justify-content:center;gap:24px">{inner}</div><figcaption style="font-size:13px;color:#4A4650">{cap}</figcaption></figure>'
    ib=iconbg(d,c); ifg=iconfg(d,c)
    rad=0 if d=='B' else 26
    app=f'<svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="Ícone de aplicação"><rect width="112" height="112" rx="{rad}" fill="{ib}"/><g transform="translate(20 20) scale(1.5)">{sym(d,ifg,"#FFFFFF" if d=="B" else None)}</g></svg>'
    mask=f'<svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="Ícone com máscara circular"><circle cx="56" cy="56" r="56" fill="{ib}"/><circle cx="56" cy="56" r="44.8" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-dasharray="3 4"/><g transform="translate(28 28) scale(1.1667)">{sym(d,ifg,"#FFFFFF" if d=="B" else None)}</g></svg>'
    fav=lambda bg: f'<div style="display:flex;align-items:center;gap:12px;padding:10px 14px;background:{bg};border-radius:4px">{svg(sym(d,c["L"]["p"] if bg=="#FFFFFF" and d!="B" else (c["K"]["p"] if d!="B" else "#FF6A13"),"#FFFFFF" if d=="B" else None,True),16,"Favicon 16 px")}{svg(sym(d,c["L"]["p"] if bg=="#FFFFFF" and d!="B" else (c["K"]["p"] if d!="B" else "#FF6A13"),"#FFFFFF" if d=="B" else None,True),32,"Favicon 32 px")}</div>'
    monoB = lambda col, bg: svg(sym(d,col,"mono" if d=="B" else None),56,"Símbolo monocromático") if d!='B' else svg(f'<rect x="7" y="7" width="34" height="34" fill="none" stroke="{col}" stroke-width="4"/><path d="M41 7V41H7Z" fill="{col}"/>',56,"Símbolo monocromático")
    mono=f'<div style="display:flex;gap:0;height:100%;width:100%"><div style="flex:1;display:flex;align-items:center;justify-content:center;gap:10px;background:#FFFFFF">{monoB("#111111","#FFF")}</div><div style="flex:1;display:flex;align-items:center;justify-content:center;background:#111111">{monoB("#FFFFFF","#111")}</div></div>'
    logos=(f'<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:20px">'
      + tile('#FFFFFF', lockup(c,d,L['t'],L['p'],L['p'] if d!='B' else '#FF6A13',36), 'Principal, tema claro')
      + tile(K['s'], lockup(c,d,K['t'],K['p'],K['p'] if d!='B' else '#FF6A13',36), 'Principal, tema escuro')
      + tile('#FFFFFF', mono, 'Monocromático (preto e branco)')
      + tile('#F3F2F5', app+mask, 'Ícone PWA 512 px (cantos) e máscara circular; tracejado = zona segura de 80 %')
      + tile('#F3F2F5', fav('#FFFFFF')+fav('#141414'), 'Favicon a 16 px e 32 px, tamanho real'+(' (versão simplificada)' if d=='C' else ''))
      + tile('#FFFFFF', lockup(c,d,L['t'],L['p'],L['p'] if d!='B' else '#FF6A13',22), 'Tamanho mínimo do logótipo: 24 px de altura')
      + '</div>')
    # palette table
    rows=[('Superfície','s',None),('Superfície elevada','r',None),('Texto','t','s'),('Texto secundário','m','s'),('Primária','p','s'),('Sobre primária','op','p'),('Secundária','sec','s'),('Destaque','a','s'),('Contorno de campos','b','s'),('Sucesso','ok','s'),('Aviso','wa','s'),('Erro','er','s'),('Informação','inf','s')]
    sw=lambda h: f'<div style="display:flex;align-items:center;gap:8px"><span style="width:22px;height:22px;border-radius:4px;background:{h};border:1px solid #00000033;flex:none"></span><code style="font-family:{c["fN"]};font-size:13px;color:#16131A">{h}</code></div>'
    td='padding:8px 10px;border-bottom:1px solid #E2DFE5;font-size:13px;color:#16131A;vertical-align:middle'
    def ratio(P,k,ref):
        if not ref: return '<br>'
        v=cr(P[k],P[ref]); return f'{v:.1f}:1'.replace('.',',')
    body=''
    for n,k,ref in rows:
        body+=f'<tr><th scope="row" style="{td};text-align:left;font-weight:600">{n}</th><td style="{td}">{sw(L[k])}</td><td style="{td};font-family:{c["fN"]}">{ratio(L,k,ref)}</td><td style="{td}">{sw(K[k])}</td><td style="{td};font-family:{c["fN"]}">{ratio(K,k,ref)}</td></tr>'
    for n,k in [('Mapa: palpite','mG'),('Mapa: local correto','mT'),('Mapa: linha','mL')]:
        body+=f'<tr><th scope="row" style="{td};text-align:left;font-weight:600">{n}</th><td style="{td}">{sw(c[k])}</td><td style="{td}">contorno duplo</td><td style="{td}">{sw(c[k])}</td><td style="{td}">igual</td></tr>'
    th='padding:10px;border-bottom:2px solid #16131A;font-size:12px;text-align:left;color:#4A4650;letter-spacing:0.04em;text-transform:uppercase'
    table=(f'<table class="pal" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:26%">Função</th><th scope="col" style="{th};width:22%">Claro</th><th scope="col" style="{th};width:15%">Contraste</th><th scope="col" style="{th};width:22%">Escuro</th><th scope="col" style="{th};width:15%">Contraste</th></tr></thead><tbody>{body}</tbody></table>'
           '<p style="margin:0;font-size:13px;line-height:19px;color:#4A4650">Contraste calculado segundo WCAG 2.1 contra a superfície (ou, na linha “Sobre primária”, contra a primária). Contornos de campos medidos como componente gráfico (mínimo 3:1). As cores de mapa são iguais nos dois temas porque o mapa não muda.</p>')
    # typography
    spec=lambda role,fam,fn,txt,sz,w,extra='': f'<div style="display:flex;flex-direction:column;gap:4px;padding:16px 0;border-bottom:1px solid #E2DFE5"><p style="{lab}">{role} · {fn} · SIL OFL 1.1</p><p style="margin:0;font-family:{fam};font-weight:{w};font-size:{sz}px;line-height:1.15;color:#16131A;{extra}">{txt}</p></div>'
    typo=(spec('Títulos',c['fH'],c['fHn'],'Orientação na Baixa: ação!',36,c['hw'],f'text-transform:{c["up"]};letter-spacing:{c["ls"]}')
          +spec('Texto corrido',c['fB'],c['fBn'],'Marque no mapa o ponto onde julga que a fotografia foi tirada. Ç, ã, õ, é, ê, à, ü.',17,400)
          +spec('Números',c['fN'],c['fNn'],'38 m · 4 620 pts · 00:42',36,c['nw'],'font-variant-numeric:tabular-nums')
          +'<div style="display:flex;flex-wrap:wrap;gap:8px 20px;padding-top:14px">'
          +''.join(f'<span style="font-size:13px;color:#4A4650"><strong style="color:#16131A">{n}</strong> {s}/{lh}</span>' for n,s,lh in c['scale'])
          +f'<span style="font-size:13px;color:#4A4650"><strong style="color:#16131A">Números</strong> {c["nscale"]}</span></div>')
    # visibility test
    bgs=[('Castanho','#C66A2C'),('Verde','#3DB54A'),('Amarelo','#FFBA35'),('Azul','#00A9E0'),('Preto','#000000'),('Branco','#FFFFFF')]
    vis='<div style="display:grid;grid-template-columns:repeat(6, minmax(0, 1fr));gap:10px">'
    for n,h in bgs:
        vis+=f'<figure style="margin:0;display:flex;flex-direction:column;gap:6px"><svg viewBox="0 0 96 96" width="100%" role="img" aria-label="Marcas sobre {n.lower()}" style="display:block;border:1px solid #D9D6DC;border-radius:{c["rS"]}px"><rect width="96" height="96" fill="{h}"/>{c["ln"](26,62,70,40)}{c["target"](70,40)}{c["guess"](26,62)}</svg><figcaption style="font-size:12px;color:#4A4650;text-align:center">{n}</figcaption></figure>'
    vis+='</div>'
    vis+=f'<p style="margin:0;font-size:13px;line-height:19px;color:#4A4650">{c["mDesc"]} Sobre fundos claros e médios conta a aresta #111 (4,9:1 sobre castanho, 7,1:1 sobre verde, 7,0:1 sobre azul, 11:1 sobre amarelo); sobre preto e cinzento de edifícios conta o halo branco (21:1 e 5,3:1).</p>'
    insp=''.join(f'<div style="padding:14px 0;border-bottom:1px solid #E2DFE5;display:flex;flex-direction:column;gap:4px"><p style="{lab}">{i+1}. {t}</p><p style="margin:0;font-size:15px;line-height:22px;color:#16131A">{x}</p></div>' for i,(t,x) in enumerate(c['insp']))
    risks=''.join(f'<li style="margin:0 0 10px;font-size:15px;line-height:22px;color:#16131A">{r}</li>' for r in c['risks'])
    sec=lambda title,inner: f'<section style="{cardS};padding:28px;display:flex;flex-direction:column;gap:18px"><h2 style="{h2}">{title}</h2>{inner}</section>'
    html=HEAD.format(t=f'{c["tag"]}: {c["name"]}, identidade')
    html+=f'<helmet>\n<link rel="stylesheet" href="{c["fonts"]}">\n<style>\nbody{{margin:0}}\n.pal tbody tr:last-child td,.pal tbody tr:last-child th{{border-bottom:0}}\n</style>\n</helmet>\n'
    html+=(f'<div style="width:1440px;box-sizing:border-box;padding:56px 64px 64px;background:#F3F1F4;font-family:{c["fB"]};color:#16131A;display:flex;flex-direction:column;gap:32px">'
      f'<header style="display:flex;justify-content:space-between;align-items:flex-end;gap:48px;padding-bottom:28px;border-bottom:2px solid #16131A"><div style="display:flex;flex-direction:column;gap:10px;max-width:820px"><p style="{lab};color:{L["p"] if d!="B" else "#C2410C"}">{c["tag"]} · OriGuesser</p>'
      f'<h1 style="margin:0;font-family:{c["fH"]};font-weight:{c["hw"]};font-size:64px;line-height:1;text-transform:{c["up"]};letter-spacing:{c["ls"]}">{c["name"]}</h1>'
      f'<p style="margin:0;font-size:19px;line-height:28px;color:#2C2830">{c["concept"]}</p></div>{lockup(c,d,L["t"],L["p"],L["p"] if d!="B" else "#FF6A13",44)}</header>'
      f'<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:32px;align-items:start">'
      f'<div style="display:flex;flex-direction:column;gap:32px">{sec("Logótipo",logos)}{sec("Tipografia",typo)}{sec("Marcas sobre o mapa: teste de visibilidade",vis)}</div>'
      f'<div style="display:flex;flex-direction:column;gap:32px">{sec("Paleta",table)}{sec("O que tirei de cada fonte",insp)}{sec("Riscos e mitigações",f"<ul style=\"margin:0;padding-left:20px\">{risks}</ul>")}</div>'
      '</div></div>\n</x-dc>\n')
    html+='<script type="text/x-dc" data-dc-script data-props=\'{"$preview":{"width":1440,"height":2300}}\'>\nclass Component extends DCLogic {\n  renderVals() { return {}; }\n}\n</script>\n</body>\n</html>\n'
    return html

# ---------- Ecras ----------
PHOTO=('<svg viewBox="0 0 360 200" width="360" height="200" role="img" aria-label="Fotografia de exemplo: rua com escadaria entre edifícios" style="display:block">'
 '<rect width="360" height="200" fill="#C9DDE8"/><path d="M0 40h90v160H0z" fill="#E6D5BC"/><path d="M90 70h70v130H90z" fill="#D2B793"/>'
 '<path d="M250 20h110v180H250z" fill="#EADFCF"/><path d="M200 60h50v140h-50z" fill="#BFA27C"/>'
 '<path d="M14 60h20v28H14zM50 60h20v28H50zM14 110h20v28H14zM50 110h20v28H50zM104 90h16v24h-16zM132 90h16v24h-16zM268 40h18v26h-18zM304 40h18v26h-18zM268 90h18v26h-18zM304 90h18v26h-18zM212 80h26v20h-26z" fill="#6F8797"/>'
 '<path d="M150 200l30-60h40l20 60z" fill="#A69C8F"/><path d="M160 180h76M167 166h62M173 152h52" stroke="#8B8174" stroke-width="3"/>'
 '<path d="M0 186h150M240 186h120" stroke="#9A9184" stroke-width="28"/><circle cx="300" cy="150" r="22" fill="#5E8B4E"/><path d="M299 170v18" stroke="#5B4636" stroke-width="5"/></svg>')

def icon(p,size=22,col='currentColor',w=2):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>'
I_X='<path d="M6 6l12 12M18 6L6 18"/>'; I_CLK='<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>'; I_PLUS='<path d="M12 5v14M5 12h14"/>'; I_MIN='<path d="M5 12h14"/>'
I_LOC='<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'; I_EXP='<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'; I_SRCH='<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'; I_CH='<path d="M6 9l6 6 6-6"/>'; I_WARN='<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>'

def ecras(d):
    c=D[d]
    rS,rM,rL,bw=c['rS'],c['rM'],c['rL'],c['bw']
    H=f'font-family:{c["fH"]};font-weight:{c["hw"]};text-transform:{c["up"]};letter-spacing:{c["ls"]}'
    N=f'font-family:{c["fN"]};font-weight:{c["nw"]};font-variant-numeric:tabular-nums'
    bt='text-transform:uppercase;letter-spacing:0.06em;' if c['btnUp'] else ''
    bfont=f'font-family:{c["fH"] if d!="C" else c["fB"]};font-weight:{700 if d!="C" else 600};font-size:{18 if d=="A" else 16}px;{bt}'
    btnP=f'min-height:52px;padding:0 22px;border-radius:{rS if d!="C" else 999}px;border:{bw}px solid var(--p);background:var(--p);color:var(--op);{bfont};cursor:pointer'
    btnS=f'min-height:52px;padding:0 22px;border-radius:{rS if d!="C" else 999}px;border:{max(bw,1)+ (1 if d=="B" else 0)}px solid var(--sec);background:transparent;color:var(--sec);{bfont};cursor:pointer'
    btnD=f'min-height:52px;padding:0 22px;border-radius:{rS if d!="C" else 999}px;border:{bw}px solid var(--er);background:var(--er);color:var(--s);{bfont};cursor:pointer'
    ib=f'width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:{rS}px;border:{bw}px solid var(--b);background:var(--r);color:var(--t);padding:0;cursor:pointer'
    phone=f'width:360px;height:760px;flex:none;border-radius:32px;overflow:hidden;background:var(--s);border:1px solid var(--b);box-shadow:0 12px 32px rgba(0,0,0,0.18);display:flex;flex-direction:column;position:relative'
    cap=lambda t: f'<p style="margin:0 0 10px;font-size:13px;font-weight:600;color:var(--m);letter-spacing:0.04em;text-transform:uppercase">{t}</p>'
    prog=''.join(f'<span style="flex:1;height:4px;border-radius:2px;background:{"var(--p)" if i<3 else "var(--b)"}"></span>' for i in range(5))
    topbar=lambda left: (f'<div style="height:56px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 16px;border-bottom:1px solid var(--b)">{left}'
        f'<div style="display:flex;align-items:center;gap:6px;color:var(--t)">{icon(I_CLK,20)}<span style="{N};font-size:20px">00:42</span></div>'
        f'<button aria-label="Sair da ronda" style="{ib};border:0;background:transparent">{icon(I_X)}</button></div>')
    rlabel=f'<div style="display:flex;align-items:baseline;gap:6px"><span style="font-size:12px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">Ronda</span><span style="{N};font-size:22px;color:var(--t)">3/5</span></div>'
    # round
    gx,gy=196,214
    r1=(f'<div>{cap("Ecrã de ronda · telemóvel 360 px")}<div style="{phone}">{topbar(rlabel)}'
        f'<div style="display:flex;gap:4px;padding:8px 16px 0;flex:none">{prog}</div>'
        f'<div style="position:relative;margin-top:8px;flex:none;height:200px">{PHOTO}'
        f'<button aria-label="Ampliar fotografia" style="{ib};position:absolute;right:10px;bottom:10px;background:rgba(17,17,17,0.72);border:0;color:#FFFFFF">{icon(I_EXP,20)}</button></div>'
        f'<div style="position:relative;height:396px;flex:none;overflow:hidden;border-top:1px solid var(--b)"><img src="{MAP}" alt="Mapa de orientação ISSprOM (exemplo)" style="width:360px;height:396px;object-fit:cover;display:block">'
        f'<svg width="360" height="396" viewBox="0 0 360 396" aria-hidden="true" style="position:absolute;inset:0">{c["guess"](gx,gy)}</svg>'
        f'<p style="position:absolute;left:12px;top:12px;margin:0;padding:6px 10px;border-radius:{rS}px;background:var(--s);color:var(--t);font-size:13px;font-weight:600;border:1px solid var(--b)">Toque para mover o palpite</p>'
        f'<div style="position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:8px"><button aria-label="Aproximar" style="{ib}">{icon(I_PLUS)}</button><button aria-label="Afastar" style="{ib}">{icon(I_MIN)}</button></div>'
        f'<button aria-label="Centrar no palpite" style="{ib};position:absolute;right:12px;bottom:12px">{icon(I_LOC)}</button>'
        f'<div style="position:absolute;left:12px;bottom:14px;display:flex;align-items:center;gap:6px;padding:4px 8px;background:var(--s);border-radius:4px;border:1px solid var(--b)"><span style="width:50px;height:4px;background:var(--t)"></span><span style="{N};font-size:12px;color:var(--t)">50 m</span></div></div>'
        f'<div style="flex:1;display:flex;align-items:center;padding:0 16px;border-top:1px solid var(--b);background:var(--s)"><button style="{btnP};width:100%">Confirmar palpite</button></div>'
        '</div></div>')
    # result
    tx,ty,gx2,gy2=118,150,232,262
    stat=lambda lab,val,unit,col: f'<div style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:13px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">{lab}</span><span style="{N};font-size:48px;line-height:52px;color:{col}">{val}<span style="font-size:20px;margin-left:4px;color:var(--m)">{unit}</span></span></div>'
    legend=(f'<div style="position:absolute;left:12px;bottom:12px;display:flex;gap:12px;padding:6px 10px;background:var(--s);border:1px solid var(--b);border-radius:{rS}px;font-size:12px;color:var(--t)">'
            f'<span style="display:flex;align-items:center;gap:4px"><svg width="20" height="24" viewBox="0 0 40 48" aria-hidden="true">{c["guess"](20,42)}</svg>Palpite</span>'
            f'<span style="display:flex;align-items:center;gap:4px"><svg width="22" height="22" viewBox="0 0 40 40" aria-hidden="true">{c["target"](20,20)}</svg>Local correto</span></div>')
    r2=(f'<div>{cap("Resultado da ronda · telemóvel 360 px")}<div style="{phone}">'
        f'<div style="height:56px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 16px;border-bottom:1px solid var(--b)">{rlabel}<span style="font-size:14px;font-weight:600;color:var(--ok)">Muito perto</span><button aria-label="Sair" style="{ib};border:0;background:transparent">{icon(I_X)}</button></div>'
        f'<div style="position:relative;height:400px;flex:none;overflow:hidden"><img src="{MAP}" alt="Mapa com o palpite e o local correto" style="width:360px;height:400px;object-fit:cover;object-position:30% 40%;display:block">'
        f'<svg width="360" height="400" viewBox="0 0 360 400" aria-hidden="true" style="position:absolute;inset:0">{c["ln"](tx,ty,gx2,gy2)}{c["target"](tx,ty)}{c["guess"](gx2,gy2)}</svg>{legend}</div>'
        f'<div style="flex:1;display:flex;flex-direction:column;gap:16px;padding:20px 16px 16px;border-top:1px solid var(--b)">'
        f'<div style="display:flex;gap:16px">{stat("Distância","38","m","var(--t)")}{stat("Pontos","4 620","","var(--p)")}</div>'
        f'<div style="display:flex;flex-direction:column;gap:6px"><div style="height:8px;border-radius:{min(rS,4)}px;background:var(--r);border:1px solid var(--b);overflow:hidden"><div style="width:92%;height:100%;background:var(--p)"></div></div>'
        f'<div style="display:flex;justify-content:space-between;font-size:13px;color:var(--m)"><span>de 5 000 pontos possíveis</span><span style="{N};font-size:13px;color:var(--t)">Tempo 00:42</span></div></div>'
        f'<div style="margin-top:auto"><button style="{btnP};width:100%">Ronda seguinte</button></div></div>'
        '</div></div>')
    # ranking desktop
    names=[('Inês Carvalho','Clube Norte',48,4712,226180),('Rui Matos','Clube Centro',52,4388,228176),('Marta Sousa','Clube Sul',45,4851,218295),('Tiago Ferreira','Clube Ilhas',50,4170,208500),('Beatriz Lopes','Clube Norte',41,4802,196882),('João Pinto','Clube Centro',44,4295,188980),('Sofia Almeida','Clube Sul',39,4610,179790),('Duarte Gomes','Clube Ilhas',42,4105,172410),('Leonor Reis','Clube Centro',36,4520,162720),('Miguel Costa','Clube Norte',38,4096,155648)]
    names.sort(key=lambda r:-r[4])
    fmt=lambda n: f'{n:,}'.replace(',',' ')
    tdc='padding:0 16px;height:46px;border-bottom:1px solid var(--b);font-size:15px;color:var(--t);vertical-align:middle'
    thc='padding:0 16px;height:44px;border-bottom:2px solid var(--t);font-size:12px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:0.06em;vertical-align:middle'
    trs=''
    for i,(n,cl,ro,av,tot) in enumerate(names):
        pos=f'<span style="{N};font-size:16px;{"color:var(--p)" if i<3 else ""}">{i+1}</span>'
        trs+=(f'<tr><td style="{tdc}">{pos}</td><th scope="row" style="{tdc};text-align:left;font-weight:600">{n}</th><td style="{tdc};color:var(--m)">{cl}</td>'
              f'<td style="{tdc};text-align:right;{N};font-weight:500">{ro}</td><td style="{tdc};text-align:right;{N};font-weight:500">{fmt(av)}</td><td style="{tdc};text-align:right;{N}">{fmt(tot)}</td></tr>')
    thead=(f'<tr><th scope="col" style="{thc};width:8%;text-align:left">Pos.</th><th scope="col" style="{thc};width:30%;text-align:left">Atleta</th><th scope="col" style="{thc};width:22%;text-align:left">Clube</th>'
           f'<th scope="col" style="{thc};width:12%;text-align:right">Rondas</th><th scope="col" style="{thc};width:12%;text-align:right">Média</th><th scope="col" style="{thc};width:16%;text-align:right">Pontos</th></tr>')
    navl=lambda t,on: f'<a href="#" style="display:flex;align-items:center;height:64px;padding:0 4px;font-weight:600;font-size:15px;text-decoration:none;color:{"var(--t)" if on else "var(--m)"};border-bottom:3px solid {"var(--p)" if on else "transparent"}">{t}</a>'
    tabs=lambda a,b: (f'<div role="tablist" style="display:flex;gap:4px;border-bottom:1px solid var(--b)"><button role="tab" aria-selected="true" style="min-height:44px;padding:0 16px;border:0;background:transparent;border-bottom:3px solid var(--p);color:var(--t);font-family:inherit;font-size:15px;font-weight:600;cursor:pointer">{a}</button>'
                      f'<button role="tab" aria-selected="false" style="min-height:44px;padding:0 16px;border:0;background:transparent;border-bottom:3px solid transparent;color:var(--m);font-family:inherit;font-size:15px;font-weight:600;cursor:pointer">{b}</button></div>')
    sel=lambda lab,val,idx: f'<div style="display:flex;flex-direction:column;gap:4px"><label for="f{idx}{d}" style="font-size:13px;font-weight:600;color:var(--m)">{lab}</label><div style="position:relative"><select id="f{idx}{d}" style="appearance:none;min-height:44px;min-width:180px;padding:0 40px 0 12px;border-radius:{rS}px;border:{bw}px solid var(--b);background:var(--r);color:var(--t);font-family:inherit;font-size:15px"><option>{val}</option></select><span style="position:absolute;right:12px;top:11px;color:var(--m);pointer-events:none">{icon(I_CH,20)}</span></div></div>'
    r3=(f'<div>{cap("Rankings · computador 1440 px")}<div style="width:1440px;height:900px;flex:none;background:var(--s);border:1px solid var(--b);border-radius:12px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.18);display:flex;flex-direction:column">'
        f'<header style="height:64px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 40px;border-bottom:1px solid var(--b);background:var(--s)">'
        f'<div style="display:flex;align-items:center;gap:48px">{lockup(c,d,"var(--t)","var(--p)","var(--p)" if d!="B" else "#FF6A13",24)}<nav aria-label="Principal" style="display:flex;gap:28px">{navl("Desafios",0)}{navl("Rankings",1)}{navl("Histórico",0)}{navl("Estatísticas",0)}</nav></div>'
        f'<a href="#" aria-label="Conta" style="width:44px;height:44px;border-radius:{22 if d!="B" else 0}px;background:var(--r);border:1px solid var(--b);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--t);text-decoration:none">IC</a></header>'
        f'<div style="flex:1;display:flex;gap:32px;padding:32px 40px;min-height:0">'
        f'<main style="flex:1;min-width:0;display:flex;flex-direction:column;gap:20px">'
        f'<div style="display:flex;justify-content:space-between;align-items:flex-end"><div><h2 style="margin:0;{H};font-size:40px;line-height:44px;color:var(--t)">Rankings</h2><p style="margin:4px 0 0;font-size:15px;color:var(--m)">Dados de exemplo · top 10 da classificação geral</p></div>{tabs("Época 2026/27","Histórico")}</div>'
        f'<div style="display:flex;gap:16px;align-items:flex-end">{sel("Escalão","Todos",1)}{sel("Clube","Todos",2)}'
        f'<div style="display:flex;flex-direction:column;gap:4px;flex:1"><label for="q{d}" style="font-size:13px;font-weight:600;color:var(--m)">Procurar atleta</label><div style="position:relative"><span style="position:absolute;left:12px;top:11px;color:var(--m)">{icon(I_SRCH,20)}</span><input id="q{d}" placeholder="Nome do atleta" style="box-sizing:border-box;width:100%;min-height:44px;padding:0 12px 0 42px;border-radius:{rS}px;border:{bw}px solid var(--b);background:var(--r);color:var(--t);font-family:inherit;font-size:15px"></div></div></div>'
        f'<table class="rk" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead>{thead}</thead><tbody>{trs}</tbody></table></main>'
        f'<aside style="width:300px;flex:none;display:flex;flex-direction:column;gap:16px">'
        f'<section style="background:var(--r);border:1px solid var(--b);border-radius:{rM}px;padding:20px;display:flex;flex-direction:column;gap:10px"><h3 style="margin:0;font-size:14px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">A sua posição</h3>'
        f'<p style="margin:0;{N};font-size:56px;line-height:56px;color:var(--p)">14.º</p><p style="margin:0;font-size:15px;color:var(--t)">de 236 atletas nesta época</p>'
        f'<div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid var(--b);font-size:14px;color:var(--m)"><span>Pontos</span><span style="{N};color:var(--t)">142 380</span></div>'
        f'<div style="display:flex;justify-content:space-between;font-size:14px;color:var(--m)"><span>Média por ronda</span><span style="{N};color:var(--t)">3 955</span></div></section>'
        f'<section style="background:var(--r);border:1px solid var(--b);border-radius:{rM}px;padding:20px;display:flex;flex-direction:column;gap:12px"><h3 style="margin:0;font-size:14px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">Desafio em curso</h3><p style="margin:0;font-size:17px;font-weight:600;color:var(--t)">Desafio semanal · Baixa</p><p style="margin:0;font-size:14px;color:var(--m)">5 rondas · termina em 3 dias</p><button style="{btnS};width:100%">Jogar desafio</button></section></aside>'
        '</div></div></div>')
    # components
    ct=lambda t: f'<h3 style="margin:0;font-size:12px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:0.08em">{t}</h3>'
    tds='padding:0 12px;height:40px;border-bottom:1px solid var(--b);font-size:14px;color:var(--t);vertical-align:middle'
    ths='padding:0 12px;height:36px;border-bottom:2px solid var(--t);font-size:12px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:0.06em;vertical-align:middle'
    mini=(f'<table class="mn" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{ths};width:30%;text-align:left">Ronda</th><th scope="col" style="{ths};width:35%;text-align:right">Distância</th><th scope="col" style="{ths};width:35%;text-align:right">Pontos</th></tr></thead><tbody>'
          + ''.join(f'<tr><th scope="row" style="{tds};text-align:left;font-weight:600">{r}</th><td style="{tds};text-align:right;{N};font-weight:500">{a}</td><td style="{tds};text-align:right;{N};font-weight:500">{b}</td></tr>' for r,a,b in [('1','12 m','4 940'),('2','85 m','3 410'),('3','38 m','4 620')])
          + '</tbody></table>')
    comp=(f'<div>{cap("Componentes base")}<div style="width:520px;flex:none;box-sizing:border-box;background:var(--s);border:1px solid var(--b);border-radius:{rM}px;padding:28px;display:flex;flex-direction:column;gap:24px">'
          f'<div style="display:flex;flex-direction:column;gap:12px">{ct("Botões")}<div style="display:flex;flex-wrap:wrap;gap:12px"><button style="{btnP}">Confirmar</button><button style="{btnS}">Cancelar</button><button style="{btnD}">Eliminar conta</button></div></div>'
          f'<div style="display:flex;flex-direction:column;gap:12px">{ct("Campo de texto")}<div style="display:flex;flex-direction:column;gap:6px"><label for="em{d}" style="font-size:14px;font-weight:600;color:var(--t)">E-mail</label><input id="em{d}" type="email" value="nome@exemplo.pt" style="box-sizing:border-box;width:100%;min-height:48px;padding:0 14px;border-radius:{rS}px;border:{bw}px solid var(--b);background:var(--r);color:var(--t);font-family:inherit;font-size:16px"><span style="font-size:13px;color:var(--m)">Enviamos uma ligação mágica para entrar sem palavra-passe.</span></div></div>'
          f'<div style="display:flex;flex-direction:column;gap:12px">{ct("Cartão")}<article style="background:var(--r);border:1px solid var(--b);border-radius:{rM}px;padding:18px;display:flex;justify-content:space-between;align-items:center;gap:16px"><div style="display:flex;flex-direction:column;gap:4px"><span style="font-size:12px;font-weight:600;color:{"var(--p)" if d=="B" else "var(--a)"};text-transform:uppercase;letter-spacing:0.06em">Desafio semanal</span><span style="{H};font-size:22px;line-height:26px;color:var(--t)">Baixa de Lisboa</span><span style="font-size:14px;color:var(--m)">5 rondas · termina em 3 dias</span></div><span style="{N};font-size:32px;color:var(--p)">5</span></article></div>'
          f'<div style="display:flex;flex-direction:column;gap:12px">{ct("Tabela")}{mini}</div>'
          f'<div style="display:flex;flex-direction:column;gap:12px">{ct("Separadores")}{tabs("Época","Histórico")}</div>'
          f'<div style="display:flex;flex-direction:column;gap:12px">{ct("Aviso")}<div role="status" style="display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:{rS}px;border:{bw}px solid var(--wa);background:var(--r);color:var(--t)"><span style="color:var(--wa);flex:none">{icon(I_WARN,22)}</span><p style="margin:0;font-size:14px;line-height:20px">Como convidado, o seu histórico não fica guardado. Crie conta para manter os resultados.</p></div></div>'
          '</div></div>')
    def vars_(P): return ''.join(f'--{k}:{v};' for k,v in P.items())
    html=HEAD.format(t=f'{c["tag"]}: ecrãs e componentes')
    html+=f'<helmet>\n<link rel="stylesheet" href="{c["fonts"]}">\n<style>\nbody{{margin:0}}\n</style>\n</helmet>\n'
    html+=(f'<div style="{{{{vars}}}}width:3000px;height:1120px;box-sizing:border-box;padding:48px;background:var(--bg);font-family:{c["fB"]};color:var(--t);display:flex;flex-direction:column;gap:28px">'
           f'<div style="display:flex;align-items:baseline;gap:20px"><h1 style="margin:0;{H};font-size:40px;line-height:44px;color:var(--t)">{c["tag"]} · {c["name"]}</h1><p style="margin:0;font-size:18px;color:var(--m)">Ecrãs de amostra e componentes base · tema {{{{temaNome}}}}</p></div>'
           f'<div style="display:flex;gap:40px;align-items:flex-start">{r1}{r2}{r3}{comp}</div></div>\n</x-dc>\n')
    props={"tema":{"editor":"enum","options":["claro","escuro"],"default":"claro"},"$preview":{"width":3000,"height":1120}}
    html+=("<script type=\"text/x-dc\" data-dc-script data-props='"+json.dumps(props,ensure_ascii=False)+"'>\nclass Component extends DCLogic {\n  renderVals() {\n"
           f"    const L = '{vars_(c['L'])}';\n    const K = '{vars_(c['K'])}';\n"
           "    const dark = (this.props.tema ?? 'claro') === 'escuro';\n    return { vars: dark ? K : L, temaNome: dark ? 'escuro' : 'claro' };\n  }\n}\n</script>\n</body>\n</html>\n")
    return html

def wrapper(d):
    c=D[d]
    return (HEAD.format(t=f'{c["tag"]}: ecrãs, tema escuro')+f'<helmet>\n<link rel="stylesheet" href="{c["fonts"]}">\n<style>\nbody{{margin:0}}\n</style>\n</helmet>\n'
            '<dc-import name="Ecras" tema="escuro" hint-size="3000px,1120px"></dc-import>\n</x-dc>\n'
            '<script type="text/x-dc" data-dc-script data-props=\'{"$preview":{"width":3000,"height":1120}}\'>\nclass Component extends DCLogic {\n  renderVals() { return {}; }\n}\n</script>\n</body>\n</html>\n')

import sys
for d in sys.argv[1:]:
    for name,fn in [('Identidade',identidade),('Ecras',ecras),('EcrasEscuro',wrapper)]:
        s=fn(d); open(f'{ROOT}/{d}/{name}.dc.html','w').write(s); print(d,name,len(s))
