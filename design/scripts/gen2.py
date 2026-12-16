import json,re
exec(open('c.py').read().split('P={')[0])
R='root/project/B2/'
U=dict(pc='/_blob/61cc9455686e5dfd5b2325d45f64af3c',pe='/_blob/188ea60b91d3ce64838c13a61ef794e0',mp='/_blob/c5ce3f0757da0c457753aaa1feb9b402',mb='/_blob/03922be421f753f6944e1ddf37a287a1',
 s='/_blob/b4badd18f00176ba90fb8871548e48e4',smp='/_blob/43af9d702daa75da826fc5fe301a8f09',smb='/_blob/2d123802ff6fc3e8c444132edde02e9f',fav='/_blob/81e6e3bdb0f017fddba42770fb346697',
 i512='/_blob/7f597cb22f925b08c562b4629cb53094',imask='/_blob/9a5b515195895c1d17e73a7b598e2a1b',p512='/_blob/9986c14f0b22fbfbf5a98adcc4b6412a',p192='/_blob/4e5181659f150e848db3334e9352b3c6',
 pmask='/_blob/64fb8d9fdb6ac0f732293e90d84af048',p180='/_blob/a9a92ae0a0b2e5b5906dfef13d2ec4e9',p32='/_blob/a476e1cbd01e86636b5650df2864a8aa',p16='/_blob/61878e4a42abbe93e70f79d69c6c7602',
 tj='/_blob/1494eaee880b2340f921783fb9be19f9',tc='/_blob/ddb22921d8608b0c2affd335f28d0f04')
FONTS='https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@500;700&display=swap'
FH="'Archivo', sans-serif";FB="'Atkinson Hyperlegible', sans-serif";FN="'JetBrains Mono', monospace"
def doc(title,w,h,body,extra_css=''):
    return (f'<!doctype html>\n<html lang="pt-PT">\n<head>\n<meta charset="utf-8">\n<title>{title}</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="stylesheet" href="{FONTS}">\n<style>\nbody{{margin:0}}\na{{color:#C2410C}}a:hover{{color:#111111}}\n{extra_css}</style>\n</helmet>\n'
            f'<div style="width:{w}px;box-sizing:border-box;padding:56px 64px 64px;background:#F3F2EF;font-family:{FB};color:#111111;display:flex;flex-direction:column;gap:32px">{body}</div>\n</x-dc>\n'
            f'<script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":{w},"height":{h}}}}}\'>\nclass Component extends DCLogic {{\n  renderVals() {{ return {{}}; }}\n}}\n</script>\n</body>\n</html>\n')
LAB='margin:0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#575550'
H2=f'margin:0;font-family:{FH};font-weight:800;font-size:28px;line-height:32px;color:#111111'
def head(kicker,title,lead):
    return (f'<header style="display:flex;flex-direction:column;gap:10px;padding-bottom:28px;border-bottom:2px solid #111111"><p style="{LAB};color:#C2410C">{kicker}</p>'
            f'<h1 style="margin:0;font-family:{FH};font-weight:800;font-size:56px;line-height:60px">{title}</h1><p style="margin:0;max-width:900px;font-size:18px;line-height:27px;color:#2B2A27">{lead}</p></header>')
def sec(title,inner,note=''):
    n=f'<p style="margin:0;font-size:15px;line-height:22px;color:#575550">{note}</p>' if note else ''
    return f'<section style="background:#FFFFFF;border:2px solid #111111;padding:28px;display:flex;flex-direction:column;gap:20px"><h2 style="{H2}">{title}</h2>{n}{inner}</section>'
def tile(bg,inner,cap,h=180,bd='#D6D3CC'):
    return f'<figure style="margin:0;display:flex;flex-direction:column;gap:8px"><div style="height:{h}px;background:{bg};border:1px solid {bd};display:flex;align-items:center;justify-content:center;gap:28px;position:relative">{inner}</div><figcaption style="font-size:14px;line-height:20px;color:#575550">{cap}</figcaption></figure>'
grid=lambda n,inner,gap=20: f'<div style="display:grid;grid-template-columns:repeat({n}, minmax(0, 1fr));gap:{gap}px">{inner}</div>'
img=lambda u,alt,h=None,w=None,st='': f'<img src="{u}" alt="{alt}" style="display:block;{f"height:{h}px;" if h else ""}{f"width:{w}px;" if w else ""}{st}">'

# ---------------- Logótipo ----------------
def logotipo():
    b=head('Direção B · Baliza · Fase 2 · Lote 1','Logótipo e ícones','Versões finais em SVG, com o nome convertido em contornos (Archivo 800), por isso não dependem de tipos de letra instalados. O símbolo é a baliza de controlo: moldura #111, metade branca e triângulo #FF6A13.')
    princ=grid(2, tile('#FFFFFF',img(U['pc'],'OriGuesser, logótipo principal para fundo claro',h=64),'Principal, fundo claro · origuesser-principal-claro.svg',220)
                 + tile('#0F0F0E',img(U['pe'],'OriGuesser, logótipo principal para fundo escuro',h=64),'Principal, fundo escuro (moldura clara #F5F4F0) · origuesser-principal-escuro.svg',220,'#0F0F0E'))
    # construção
    k=8
    cons=(f'<svg width="400" height="400" viewBox="-4 -4 56 56" role="img" aria-label="Construção do símbolo numa grelha de 48 unidades">'
          + ''.join(f'<path d="M{i} 0V48M0 {i}H48" stroke="#E4E1DA" stroke-width="0.12"/>' for i in range(0,49,2))
          + '<path d="M5 5h38v38H5z" fill="#111111"/><path d="M9 9h30v30H9z" fill="#FFFFFF"/><path d="M39 9v30H9z" fill="#FF6A13"/>'
          + '<path d="M0 0H48V48H0z" fill="none" stroke="#C2410C" stroke-width="0.25" stroke-dasharray="1 1"/>'
          + '</svg>')
    legend=('<ul style="margin:0;padding-left:20px;font-size:16px;line-height:26px;color:#111111">'
            '<li>Grelha de 48 unidades; símbolo com 38 × 38, centrado (margem de 5).</li>'
            '<li>Moldura com 4 unidades (10,5 % do lado); interior de 30 × 30.</li>'
            '<li>Diagonal do canto superior direito ao inferior esquerdo; triângulo laranja em baixo à direita, como na baliza real.</li>'
            '<li>Logótipo: símbolo com 88 % da altura das maiúsculas mais 26 % de espaço até ao nome; nome em Archivo 800 com espaçamento −2 %.</li>'
            '<li>Favicon: moldura engrossada para 6 unidades e símbolo com 42 × 42, para manter a moldura visível a 16 px.</li></ul>')
    cs=(f'<div style="display:flex;align-items:center;justify-content:center;height:220px;background:#FFFFFF;border:1px solid #D6D3CC"><div style="position:relative;padding:32px;outline:1px dashed #C2410C;background:repeating-linear-gradient(45deg,#FFF3EC 0 6px,#FFFFFF 6px 12px)">{img(U["pc"],"Logótipo com área de proteção",h=64)}'
        '<span style="position:absolute;left:4px;top:4px;font-size:12px;font-weight:700;color:#C2410C">x</span></div></div>')
    construcao=sec('Construção, área de proteção e tamanhos mínimos', grid(2, f'<div style="display:flex;gap:24px;align-items:flex-start">{cons}</div>' + f'<div style="display:flex;flex-direction:column;gap:20px">{legend}{cs}<p style="margin:0;font-size:15px;line-height:22px;color:#575550">Área de proteção x = metade da altura do símbolo, em todos os lados. Tamanho mínimo do logótipo: 24 px de altura (ecrã) ou 8 mm (impressão). Abaixo de 24 px usa-se só o símbolo; abaixo de 24 px de lado, a versão favicon.</p></div>',32))
    mono=sec('Monocromático', grid(4, tile('#FFFFFF',img(U['mp'],'Logótipo monocromático preto',h=40),'Logótipo preto',160)
               + tile('#111111',img(U['mb'],'Logótipo monocromático branco',h=40),'Logótipo branco',160,'#111111')
               + tile('#FFFFFF',img(U['smp'],'Símbolo monocromático preto',h=72),'Símbolo preto',160)
               + tile('#111111',img(U['smb'],'Símbolo monocromático branco',h=72),'Símbolo branco',160,'#111111')),
             'Para gravação, carimbos, fax, documentos a uma cor e fundos fotográficos. A metade branca passa a transparente.')
    safe='<span style="position:absolute;width:128px;height:128px;border-radius:50%;border:1.5px dashed #FF6A13" aria-hidden="true"></span>'
    icons=sec('Ícones da aplicação e favicon', grid(4,
        tile('#F3F2EF',f'<div style="display:flex;align-items:flex-end;gap:20px">{img(U["fav"],"Favicon 16 px",w=16)}{img(U["fav"],"Favicon 32 px",w=32)}{img(U["fav"],"Favicon 48 px",w=48)}</div>','favicon.svg a 16, 32 e 48 px (tamanho real)',200)
      + tile('#F3F2EF',img(U['i512'],'Ícone de aplicação 512 px',w=160),'icon-512.svg · fundo #111 em toda a área',200)
      + tile('#F3F2EF',f'<div style="position:relative;width:160px;height:160px;display:flex;align-items:center;justify-content:center">{img(U["imask"],"Ícone com máscara circular",w=160,st="border-radius:50%")}{safe}</div>','icon-maskable-512.svg · tracejado = zona segura (80 %)',200)
      + tile('#F3F2EF',f'<div style="display:flex;align-items:center;gap:16px">{img(U["p180"],"Ícone Apple 180 px",w=90,st="border-radius:20px")}{img(U["p192"],"Ícone 192 px",w=64)}</div>','PNG: apple-touch-icon 180, icon-192',200)))
    bad=lambda inner,txt: f'<figure style="margin:0;display:flex;flex-direction:column;gap:8px"><div style="height:150px;background:#FFFFFF;border:1px solid #D6D3CC;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden">{inner}<span style="position:absolute;top:8px;left:8px;padding:2px 8px;background:#B91C1C;color:#FFFFFF;font-size:12px;font-weight:700;letter-spacing:0.04em">NÃO</span></div><figcaption style="font-size:14px;line-height:20px;color:#111111">{txt}</figcaption></figure>'
    misuse=sec('Utilizações incorretas', grid(4,
        bad(img(U['s'],'Símbolo rodado',w=80,st='transform:rotate(45deg)'),'Rodar o símbolo. A rotação de 45° está reservada ao marcador do palpite no mapa.')
      + bad(f'<div style="background:#FFBA35;padding:24px">{img(U["pc"],"Logótipo sobre amarelo",h=40)}</div>','Colocar sobre amarelo, laranja ou fotografias movimentadas: usar a versão monocromática.')
      + bad(img(U['pc'],'Logótipo deformado',h=26,st='transform:scaleX(1.5)'),'Esticar, comprimir ou mudar proporções.')
      + bad(img(U['pc'],'Logótipo com sombra',h=40,st='filter:drop-shadow(4px 4px 0 #FF6A13)'),'Juntar sombras, contornos, gradientes ou outras cores.')))
    files=[('Logótipo principal, claro (SVG)',U['pc']),('Logótipo principal, escuro (SVG)',U['pe']),('Logótipo monocromático preto (SVG)',U['mp']),('Logótipo monocromático branco (SVG)',U['mb']),
           ('Símbolo (SVG)',U['s']),('Símbolo preto (SVG)',U['smp']),('Símbolo branco (SVG)',U['smb']),('Favicon (SVG)',U['fav']),('Favicon 32 px (PNG)',U['p32']),('Favicon 16 px (PNG)',U['p16']),
           ('Ícone PWA 512 px (SVG)',U['i512']),('Ícone PWA 512 px (PNG)',U['p512']),('Ícone PWA 192 px (PNG)',U['p192']),('Ícone PWA com máscara 512 px (SVG)',U['imask']),('Ícone PWA com máscara 512 px (PNG)',U['pmask']),('Ícone Apple 180 px (PNG)',U['p180'])]
    fl=grid(4,''.join(f'<a href="{u}" download style="display:flex;align-items:center;min-height:44px;padding:0 14px;border:2px solid #111111;background:#FFFFFF;color:#111111;font-weight:700;font-size:14px;text-decoration:none">{t}</a>' for t,u in files),12)
    b+=princ+construcao+mono+icons+misuse+sec('Ficheiros para descarregar',fl)
    return doc('Direção B: logótipo e ícones',1440,2900,b)

# ---------------- Tokens ----------------
TJ=json.load(open('export/tokens/origuesser-tokens.json'))
def tokens():
    b=head('Direção B · Baliza · Fase 2 · Lote 1','Tokens de design','Nomes semânticos pedidos, com valores para os temas claro e escuro. Fonte única: origuesser-tokens.json (formato W3C Design Tokens) e origuesser-tokens.css (variáveis CSS, com tema automático e redução de movimento).')
    td='padding:10px 12px;border-bottom:1px solid #D6D3CC;font-size:14px;line-height:20px;color:#111111;vertical-align:middle'
    th='padding:10px 12px;border-bottom:2px solid #111111;font-size:12px;font-weight:700;text-align:left;color:#575550;letter-spacing:0.05em;text-transform:uppercase;vertical-align:bottom'
    code=lambda t: f'<code style="font-family:{FN};font-size:13px">{t}</code>'
    sw=lambda h: f'<div style="display:flex;align-items:center;gap:8px"><span style="width:24px;height:24px;background:{h};border:1px solid #11111140;flex:none"></span>{code(h)}</div>'
    Lc=TJ['color']['light'];Kc=TJ['color']['dark']
    refs={'text':'surface','textMuted':'surface','primary':'surface','onPrimary':'primary','accent':'surface','border':'surface','success':'surface','warning':'surface','danger':'surface','info':'surface','onDanger':'danger','focusRing':'surface'}
    use={'surface':'Fundo base','surfaceRaised':'Cartões, campos, barras','text':'Texto principal','textMuted':'Texto secundário, legendas','primary':'Ações principais, ligações, destaque de texto','onPrimary':'Texto e ícones sobre primary','accent':'Só gráfico: símbolo, barras, marcador','border':'Contorno de campos e cartões (≥ 3:1)','success':'Estado positivo','warning':'Aviso','danger':'Erro, ação destrutiva','info':'Informação',
         'mapGuess':'Núcleo do palpite','mapTarget':'Anel do local correto','mapLine':'Linha palpite–local','mapEdge':'Aresta exterior das marcas','mapHalo':'Halo das marcas','onDanger':'Texto sobre danger','focusRing':'Anel de foco'}
    def rt(P,k):
        if k not in refs: return '<br>'
        v=cr(P[k]['$value'],P[refs[k]]['$value']); return f'{v:.1f}:1'.replace('.',',')
    rows=''
    for k in Lc:
        prop=' <span style="font-size:11px;font-weight:700;color:#1A7F37;letter-spacing:0.04em">APROVADO</span>' if 'Extensão' in Lc[k].get('$description','') else ''
        rows+=f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("color."+k)}{prop}</th><td style="{td}">{sw(Lc[k]["$value"])}</td><td style="{td};font-family:{FN};font-size:13px">{rt(Lc,k)}</td><td style="{td}">{sw(Kc[k]["$value"])}</td><td style="{td};font-family:{FN};font-size:13px">{rt(Kc,k)}</td><td style="{td};color:#575550">{use.get(k,"")}</td></tr>'
    ctab=(f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:22%">Token</th><th scope="col" style="{th};width:14%">Claro</th><th scope="col" style="{th};width:10%">Contraste</th><th scope="col" style="{th};width:14%">Escuro</th><th scope="col" style="{th};width:10%">Contraste</th><th scope="col" style="{th};width:30%">Uso</th></tr></thead><tbody>{rows}</tbody></table>')
    cnote='Contraste WCAG 2.1 contra color.surface (onPrimary contra primary; onDanger contra danger). As cores de mapa não mudam com o tema, porque o mapa não muda; a legibilidade vem do contorno duplo (mapEdge + mapHalo).'
    # tipografia
    F=TJ['font'];sz=F['size'];lh=F['lineHeight']
    fam={'xs':'body','sm':'body','md':'body','lg':'heading','xl':'heading','2xl':'heading','3xl':'heading','numSm':'numeric','numMd':'numeric','numLg':'numeric','numXl':'numeric'}
    famcss={'body':FB,'heading':FH,'numeric':FN}
    wt={'body':400,'heading':800,'numeric':700}
    sample={'body':'Marque o ponto no mapa','heading':'Ronda seguinte','numeric':'4 620'}
    trow=''
    for k in sz:
        f=fam[k];px=int(sz[k]['$value'][:-2])
        trow+=f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("font.size."+k)}</th><td style="{td};font-family:{FN};font-size:13px">{sz[k]["$value"]} / {lh[k]["$value"]}</td><td style="{td}">{code("font."+f)}</td><td style="{td}"><span style="font-family:{famcss[f]};font-weight:{wt[f]};font-size:{min(px,44)}px;line-height:1.15;white-space:nowrap">{sample[f]}</span></td></tr>'
    ttab=f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:24%">Token</th><th scope="col" style="{th};width:18%">Tamanho / entrelinha</th><th scope="col" style="{th};width:18%">Família</th><th scope="col" style="{th};width:40%">Amostra</th></tr></thead><tbody>{trow}</tbody></table>'
    fams=(f'<div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:16px">'
          + ''.join(f'<div style="border:1px solid #D6D3CC;padding:16px;display:flex;flex-direction:column;gap:6px"><p style="{LAB}">{code("font."+n)}</p><p style="margin:0;font-family:{famcss[n]};font-weight:{wt[n]};font-size:26px;line-height:32px">{s}</p><p style="margin:0;font-size:14px;line-height:20px;color:#575550">{d}</p></div>'
                    for n,s,d in [('heading','Archivo','Títulos e botões · 600, 800 · SIL OFL 1.1 · latin, latin-ext'),('body','Atkinson Hyperlegible','Texto corrido e interface · 400, 700 · SIL OFL 1.1 · latin, latin-ext'),('numeric','JetBrains Mono','Pontos, distâncias, cronómetro · 500, 700 · SIL OFL 1.1 · latin, latin-ext')])
          + '</div>')
    wrow=''.join(f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("font.weight."+k)}</th><td style="{td};font-family:{FN};font-size:13px">{v["$value"]}</td></tr>' for k,v in F['weight'].items())
    wtab=f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:60%">Token</th><th scope="col" style="{th};width:40%">Valor</th></tr></thead><tbody>{wrow}</tbody></table>'
    # space radius shadow motion
    srow=''.join(f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("space."+k)}</th><td style="{td};font-family:{FN};font-size:13px">{v["$value"]}</td><td style="{td}"><span style="display:block;height:12px;width:{v["$value"]};background:#FF6A13"></span></td></tr>' for k,v in TJ['space'].items())
    stab=f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:40%">Token</th><th scope="col" style="{th};width:25%">Valor</th><th scope="col" style="{th};width:35%">Escala</th></tr></thead><tbody>{srow}</tbody></table>'
    rnote={'none':'Por defeito em tudo (marca de arestas retas)','xs':'Só barras de progresso finas','full':'Só pontos de estado e avatares'}
    rrow=''.join(f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("radius."+k)}</th><td style="{td};font-family:{FN};font-size:13px">{v["$value"]}</td><td style="{td};color:#575550">{rnote[k]}</td></tr>' for k,v in TJ['radius'].items())
    rtab=f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:30%">Token</th><th scope="col" style="{th};width:20%">Valor</th><th scope="col" style="{th};width:50%">Uso</th></tr></thead><tbody>{rrow}</tbody></table>'
    shn={'none':'Superfícies planas (por defeito)','sm':'Campos elevados, barras fixas','md':'Folhas e menus sobre o mapa','hard':'Cartão em destaque (desafio, resultado); assinatura da marca'}
    shrow=''.join(f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("shadow."+k)}</th><td style="{td};font-family:{FN};font-size:12px">{TJ["shadow"]["light"][k]["$value"]}</td><td style="{td};font-family:{FN};font-size:12px">{TJ["shadow"]["dark"][k]["$value"]}</td><td style="{td}"><span style="display:block;width:56px;height:32px;background:#FFFFFF;border:1px solid #111111;box-shadow:{TJ["shadow"]["light"][k]["$value"]}"></span></td><td style="{td};color:#575550">{shn[k]}</td></tr>' for k in TJ['shadow']['light'])
    shtab=f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:16%">Token</th><th scope="col" style="{th};width:24%">Claro</th><th scope="col" style="{th};width:24%">Escuro</th><th scope="col" style="{th};width:12%">Amostra</th><th scope="col" style="{th};width:24%">Uso</th></tr></thead><tbody>{shrow}</tbody></table>'
    mn={'instant':'Mudanças de estado sem animação','fast':'Foco, pressão de botão, separadores','base':'Folhas, avisos, marcador a assentar','slow':'Linha do resultado a desenhar-se','standard':'Movimentos dentro do ecrã','enter':'Elementos a entrar','exit':'Elementos a sair'}
    mrow=''.join(f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("motion.duration."+k)}</th><td style="{td};font-family:{FN};font-size:13px">{v["$value"]}</td><td style="{td};color:#575550">{mn[k]}</td></tr>' for k,v in TJ['motion']['duration'].items())
    mrow+=''.join(f'<tr><th scope="row" style="{td};text-align:left;font-weight:400">{code("motion.easing."+k)}</th><td style="{td};font-family:{FN};font-size:12px">{v["$value"]}</td><td style="{td};color:#575550">{mn[k]}</td></tr>' for k,v in TJ['motion']['easing'].items())
    mtab=f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:38%">Token</th><th scope="col" style="{th};width:30%">Valor</th><th scope="col" style="{th};width:32%">Uso</th></tr></thead><tbody>{mrow}</tbody></table>'
    mnote='Com prefers-reduced-motion: reduce, todas as durações passam a 0 ms (o CSS exportado já o faz): o marcador aparece sem queda, a linha do resultado aparece completa e não há deslizamentos.'
    dl=(f'<div style="display:flex;gap:12px;flex-wrap:wrap"><a href="{U["tj"]}" download style="display:flex;align-items:center;min-height:44px;padding:0 18px;background:#C2410C;color:#FFFFFF;font-weight:700;text-decoration:none">Descarregar origuesser-tokens.json</a>'
        f'<a href="{U["tc"]}" download style="display:flex;align-items:center;min-height:44px;padding:0 18px;border:2px solid #111111;color:#111111;font-weight:700;text-decoration:none">Descarregar origuesser-tokens.css</a></div>')
    b+=dl+sec('Cor',ctab,cnote)
    b+=sec('Tipografia',fams+ttab,'Tamanhos em px no JSON e em rem (base 16 px) no CSS. Números sempre com algarismos tabulares e espaço fino como separador de milhares (4 620).')
    b+=grid(2, sec('Peso',wtab)+sec('Cantos',rtab) ,32)
    b+=grid(2, sec('Espaçamento',stab,'Escala de 4 px. Margens laterais: 16 px no telemóvel, 40 px no computador.')+f'<div style="display:flex;flex-direction:column;gap:32px">{sec("Sombra",shtab)}{sec("Movimento",mtab,mnote)}</div>',32)
    css='.t tbody tr:last-child td,.t tbody tr:last-child th{border-bottom:0}\n'
    return doc('Direção B: tokens de design',1440,4400,b,css)

# ---------------- Decisões ----------------
def decisoes():
    b=head('Direção B · Baliza · Registo','Decisões','Decisões tomadas por si e propostas minhas que aguardam aprovação. Atualizado no fim de cada lote.')
    td='padding:12px;border-bottom:1px solid #D6D3CC;font-size:15px;line-height:22px;color:#111111;vertical-align:top'
    th='padding:10px 12px;border-bottom:2px solid #111111;font-size:12px;font-weight:700;text-align:left;color:#575550;letter-spacing:0.05em;text-transform:uppercase'
    def tab(rows):
        r=''.join(f'<tr><th scope="row" style="{td};text-align:left;font-family:{FN};font-size:13px">{a}</th><td style="{td}">{x}</td><td style="{td};color:#575550">{o}</td><td style="{td};font-family:{FN};font-size:13px;color:#575550">{dt}</td></tr>' for a,x,o,dt in rows)
        return f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{th};width:8%">N.º</th><th scope="col" style="{th};width:58%">Decisão</th><th scope="col" style="{th};width:20%">Origem</th><th scope="col" style="{th};width:14%">Data</th></tr></thead><tbody>{r}</tbody></table>'
    tomadas=[('D1','Direção B (Baliza) escolhida para a fase 2.','Resposta à P1','2026-12-16'),('D2','Sem alterações à direção B tal como apresentada na fase 1.','Resposta à P2','2026-12-16'),('D4','Lotes 3 a 6 feitos de uma só vez, sem paragens intermédias.','Pedido do utilizador','2026-12-16'),('D5','Painel de administração no telemóvel em versão compacta (consulta e ações rápidas); edição completa só no computador.','Resposta à P5','2026-12-16'),('D6','Manter os dois temas, claro e escuro, com mudança automática conforme a preferência do sistema e escolha manual na conta.','Resposta à P6','2026-12-16'),('D3','Aprovadas as propostas P-1 a P-6: tokens mapEdge, mapHalo, onDanger e focusRing; moldura clara em fundo escuro; dois laranjas; favicon reforçado; sombra shadow.hard só em destaques.','Resposta à P3','2026-12-16')]
    prop=[('P-1','Tokens extra color.mapEdge (#111) e color.mapHalo (#FFF), que formalizam o contorno duplo das marcas no mapa.','Aprovada (D3)','2026-12-16'),
          ('P-2','Tokens extra color.onDanger e color.focusRing (anel de foco de 2 px com afastamento de 2 px).','Aprovada (D3)','2026-12-16'),
          ('P-3','No logótipo para fundo escuro, a moldura do símbolo passa a #F5F4F0 (o #111 desaparecia em fundo escuro). O mesmo nos ícones da aplicação.','Aprovada (D3)','2026-12-16'),
          ('P-4','Dois laranjas: #FF6A13 só em gráficos (símbolo, marcador); #C2410C para texto e botões em tema claro (AA).','Aprovada (D3)','2026-12-16'),
          ('P-5','Favicon com moldura engrossada (6/48) para continuar legível a 16 px.','Aprovada (D3)','2026-12-16'),
          ('P-6','Sombra de assinatura shadow.hard (4 px deslocada, sem desfocagem) só em cartões de destaque.','Aprovada (D3)','2026-12-16')]
    pend=[('<br>','Sem questões em aberto.','<br>','<br>')]
    b+=sec('Decisões tomadas',tab(tomadas))+sec('Propostas aprovadas (ver D3)',tab(prop))+sec('Em aberto',tab(pend))
    return doc('Direção B: registo de decisões',1200,1800,b,'.t tbody tr:last-child td,.t tbody tr:last-child th{border-bottom:0}\n')

for n,f in [('Decisoes',decisoes)]:
    s=f(); open(R+n+'.dc.html','w').write(s); print(n,len(s))
