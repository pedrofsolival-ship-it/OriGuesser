import json
exec(open('c.py').read().split('P={')[0].replace('def L(','def Lum(').replace('L(a),L(b)','Lum(a),Lum(b)'))
L=dict(surface='#FFFFFF',surfaceRaised='#F3F2EF',text='#111111',textMuted='#575550',primary='#C2410C',onPrimary='#FFFFFF',accent='#FF6A13',border='#8A8780',success='#1A7F37',warning='#8A5A00',danger='#B91C1C',info='#1D4ED8',mapGuess='#FF6A13',mapTarget='#111111',mapLine='#111111')
K=dict(surface='#0F0F0E',surfaceRaised='#1C1B19',text='#F5F4F0',textMuted='#ABA89F',primary='#FF7A3D',onPrimary='#111111',accent='#FF6A13',border='#6B6862',success='#4ADE80',warning='#FBBF24',danger='#F87171',info='#7AA7FF',mapGuess='#FF6A13',mapTarget='#111111',mapLine='#111111')
# extensões propostas (marcadas): contorno duplo e texto sobre perigo
XL=dict(mapEdge='#111111',mapHalo='#FFFFFF',onDanger='#FFFFFF',focusRing='#111111')
XK=dict(mapEdge='#111111',mapHalo='#FFFFFF',onDanger='#111111',focusRing='#F5F4F0')
for n,P,X in (('claro',L,XL),('escuro',K,XK)):
    print(n,'onDanger/danger',round(cr(X['onDanger'],P['danger']),2),'focus/surface',round(cr(X['focusRing'],P['surface']),2),'focus/raised',round(cr(X['focusRing'],P['surfaceRaised']),2),'primary/raised',round(cr(P['primary'],P['surfaceRaised']),2),'muted/raised',round(cr(P['textMuted'],P['surfaceRaised']),2),'border/raised',round(cr(P['border'],P['surfaceRaised']),2))
desc={'accent':'Só gráfico (marcas, símbolo, barras). Nunca texto sobre fundo claro (2,9:1).','mapGuess':'Núcleo do marcador do palpite; usar sempre com mapEdge e mapHalo.','mapTarget':'Anel do local correto; sempre com mapHalo.','mapLine':'Linha palpite–local; pontilhado 2 6 sobre mapHalo 6 px e mapEdge 8 px.'}
font=dict(heading="'Archivo', system-ui, sans-serif",body="'Atkinson Hyperlegible', system-ui, sans-serif",numeric="'JetBrains Mono', ui-monospace, monospace")
size={'xs':13,'sm':15,'md':17,'lg':18,'xl':24,'2xl':32,'3xl':44,'numSm':18,'numMd':28,'numLg':36,'numXl':52}
lh={'xs':18,'sm':22,'md':26,'lg':24,'xl':30,'2xl':36,'3xl':48,'numSm':24,'numMd':32,'numLg':40,'numXl':56}
weight={'regular':400,'medium':500,'semibold':600,'bold':700,'extrabold':800}
space={'0':0,'1':4,'2':8,'3':12,'4':16,'5':20,'6':24,'8':32,'10':40,'12':48,'16':64}
radius={'none':0,'xs':2,'full':9999}
shadowL={'none':'none','sm':'0 1px 2px rgba(17,17,17,0.12)','md':'0 8px 24px rgba(17,17,17,0.16)','hard':'4px 4px 0 #111111'}
shadowK={'none':'none','sm':'0 1px 2px rgba(0,0,0,0.5)','md':'0 8px 24px rgba(0,0,0,0.6)','hard':'4px 4px 0 #FF6A13'}
dur={'instant':0,'fast':120,'base':200,'slow':320}
ease={'standard':'cubic-bezier(0.2, 0, 0, 1)','enter':'cubic-bezier(0, 0, 0, 1)','exit':'cubic-bezier(0.3, 0, 1, 1)'}
def col(P,X):
    o={k:{'$type':'color','$value':v} for k,v in P.items()}
    for k in desc: o[k]['$description']=desc[k]
    for k,v in X.items(): o[k]={'$type':'color','$value':v,'$description':'Extensão proposta, por aprovar.'}
    return o
tok={'$description':'OriGuesser · Direção B (Baliza) · tokens v0.1 · formato W3C Design Tokens (rascunho)',
 'color':{'light':col(L,XL),'dark':col(K,XK)},
 'font':{'heading':{'$type':'fontFamily','$value':font['heading']},'body':{'$type':'fontFamily','$value':font['body']},'numeric':{'$type':'fontFamily','$value':font['numeric']},
   'size':{k:{'$type':'dimension','$value':f'{v}px'} for k,v in size.items()},'lineHeight':{k:{'$type':'dimension','$value':f'{v}px'} for k,v in lh.items()},
   'weight':{k:{'$type':'fontWeight','$value':v} for k,v in weight.items()}},
 'space':{k:{'$type':'dimension','$value':f'{v}px'} for k,v in space.items()},
 'radius':{k:{'$type':'dimension','$value':f'{v}px'} for k,v in radius.items()},
 'shadow':{'light':{k:{'$type':'shadow','$value':v} for k,v in shadowL.items()},'dark':{k:{'$type':'shadow','$value':v} for k,v in shadowK.items()}},
 'motion':{'duration':{k:{'$type':'duration','$value':f'{v}ms'} for k,v in dur.items()},'easing':{k:{'$type':'cubicBezier','$value':v} for k,v in ease.items()}}}
json.dump(tok,open('export/tokens/origuesser-tokens.json','w'),ensure_ascii=False,indent=2)
kc=lambda k: k[0].lower()+''.join('-'+ch.lower() if ch.isupper() else ch for ch in k[1:])
css=['/* OriGuesser · Direção B (Baliza) · tokens v0.1 */','@import url("https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@500;700&display=swap");',':root {','  color-scheme: light;']
for k,v in {**L,**XL}.items(): css.append(f'  --color-{kc(k)}: {v};')
for k,v in font.items(): css.append(f'  --font-{k}: {v};')
for k,v in size.items(): css.append(f'  --font-size-{kc(k)}: {v/16:g}rem;')
for k,v in lh.items(): css.append(f'  --line-height-{kc(k)}: {v/16:g}rem;')
for k,v in weight.items(): css.append(f'  --font-weight-{k}: {v};')
for k,v in space.items(): css.append(f'  --space-{k}: {v/16:g}rem;')
for k,v in radius.items(): css.append(f'  --radius-{k}: {v}px;')
for k,v in shadowL.items(): css.append(f'  --shadow-{k}: {v};')
for k,v in dur.items(): css.append(f'  --motion-duration-{k}: {v}ms;')
for k,v in ease.items(): css.append(f'  --motion-easing-{k}: {v};')
css.append('}')
dark=['  color-scheme: dark;']+[f'  --color-{kc(k)}: {v};' for k,v in {**K,**XK}.items()]+[f'  --shadow-{k}: {v};' for k,v in shadowK.items()]
css+=['@media (prefers-color-scheme: dark) {',"  :root:not([data-theme='light']) {"]+['  '+x for x in dark]+['  }','}',"[data-theme='dark'] {"]+dark+['}']
css+=['@media (prefers-reduced-motion: reduce) {','  :root { --motion-duration-fast: 0ms; --motion-duration-base: 0ms; --motion-duration-slow: 0ms; }','  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }','}']
open('export/tokens/origuesser-tokens.css','w').write('\n'.join(css)+'\n')
json.load(open('export/tokens/origuesser-tokens.json')); print('ok', len(css))
