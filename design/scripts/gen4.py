import json
FONTS='https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@500;700&display=swap'
FH="'Archivo', sans-serif";FN="'JetBrains Mono', monospace"
L=dict(bg='#E4E2DC',s='#FFFFFF',r='#F3F2EF',t='#111111',m='#575550',p='#C2410C',op='#FFFFFF',a='#FF6A13',b='#8A8780',ok='#1A7F37',wa='#8A5A00',er='#B91C1C',inf='#1D4ED8',od='#FFFFFF',fr='#111111',pd='#9A3412')
K=dict(bg='#000000',s='#0F0F0E',r='#1C1B19',t='#F5F4F0',m='#ABA89F',p='#FF7A3D',op='#111111',a='#FF6A13',b='#6B6862',ok='#4ADE80',wa='#FBBF24',er='#F87171',inf='#7AA7FF',od='#111111',fr='#F5F4F0',pd='#FF9A66')
v=lambda P:''.join(f'--{k}:{x};' for k,x in P.items())
FOC='outline:2px solid var(--fr);outline-offset:2px;'
SP='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="animation:og-spin 0.8s linear infinite"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="40 20"/></svg>'
STATES=['Normal','Foco','Ativo','Desativado','Erro','Carregamento']
NA='<span style="font-size:13px;color:var(--m)">Não se aplica</span>'
def btn(kind,st):
    base='min-height:52px;padding:0 22px;font-family:'+FH+';font-weight:800;font-size:16px;display:inline-flex;align-items:center;gap:8px;border-radius:0;cursor:pointer;'
    c={'p':('var(--p)','var(--op)','var(--p)'),'s':('transparent','var(--t)','var(--t)'),'d':('var(--er)','var(--od)','var(--er)')}[kind]
    bg,fg,bd=c; lab={'p':'Confirmar','s':'Cancelar','d':'Eliminar'}[kind]
    extra='';dis=''
    if st=='Erro': return NA
    if st=='Foco': extra=FOC
    if st=='Ativo': extra='transform:translate(2px,2px);'+('background:var(--pd);border-color:var(--pd);' if kind=='p' else 'background:var(--r);' if kind=='s' else 'filter:brightness(0.88);')
    if st=='Desativado': bg,fg,bd='var(--r)','var(--m)','var(--b)';dis=' disabled aria-disabled="true"';extra+='cursor:not-allowed;'
    inner=lab
    if st=='Carregamento': inner=SP+'A enviar…'; dis=' aria-busy="true"'
    return f'<button{dis} style="{base}background:{bg};color:{fg};border:2px solid {bd};{extra}">{inner}</button>'
def field(st,i):
    bd='var(--b)';bw=2;extra='';val='nome@exemplo.pt';help='<span style="font-size:13px;color:var(--m)">Enviamos uma ligação mágica.</span>';dis='';inv=''
    if st=='Foco': bd='var(--t)';extra=FOC
    if st=='Ativo': bd='var(--t)';val='nome@exe'
    if st=='Desativado': dis=' disabled';extra='background:var(--s);color:var(--m);cursor:not-allowed;'
    if st=='Erro': bd='var(--er)';val='nome@';inv=' aria-invalid="true"';help=f'<span style="font-size:13px;color:var(--er);font-weight:700">Indique um e-mail válido.</span>'
    if st=='Carregamento': help=f'<span style="font-size:13px;color:var(--m);display:flex;gap:6px;align-items:center">{SP}A verificar…</span>'
    return (f'<div style="display:flex;flex-direction:column;gap:6px;width:100%"><label for="f{i}{st}" style="font-size:14px;font-weight:700;color:var(--t)">E-mail</label>'
            f'<input id="f{i}{st}"{dis}{inv} value="{val}" style="box-sizing:border-box;width:100%;min-height:48px;padding:0 12px;border:{bw}px solid {bd};background:var(--r);color:var(--t);font-family:inherit;font-size:16px;border-radius:0;{extra}">{help}</div>')
def card(st):
    if st=='Erro': return NA
    if st=='Carregamento':
        bar=lambda w,h: f'<span style="display:block;width:{w};height:{h}px;background:var(--r)"></span>'
        return f'<div aria-busy="true" style="width:100%;box-sizing:border-box;border:2px solid var(--b);background:var(--s);padding:16px;display:flex;flex-direction:column;gap:8px">{bar("40%",10)}{bar("80%",18)}{bar("60%",10)}</div>'
    bd='var(--t)';extra='';sh=''
    if st=='Foco': extra=FOC
    if st=='Ativo': sh='box-shadow:4px 4px 0 var(--a);'
    op='border-color:var(--b);' if st=='Desativado' else ''
    tag='Terminado' if st=='Desativado' else 'Desafio semanal'
    return (f'<a href="#" style="width:100%;box-sizing:border-box;text-decoration:none;border:2px solid {bd};background:var(--s);padding:16px;display:flex;justify-content:space-between;gap:8px;{extra}{sh}{op}">'
            f'<span style="display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;font-weight:700;color:{'var(--m)' if st=='Desativado' else 'var(--p)'};text-transform:uppercase;letter-spacing:0.06em">{tag}</span><span style="font-family:{FH};font-weight:800;font-size:18px;color:var(--t)">Baixa de Lisboa</span><span style="font-size:13px;color:var(--m)">5 rondas</span></span>'
            f'<span style="font-family:{FN};font-weight:700;font-size:28px;color:{'var(--m)' if st=='Desativado' else 'var(--p)'}">5</span></a>')
def tabs(st):
    if st in ('Erro','Carregamento'): return NA
    b2s='color:var(--m);border-bottom:3px solid transparent;'; extra=''
    if st=='Foco': extra=FOC
    if st=='Ativo': b2s='color:var(--t);border-bottom:3px solid var(--p);'
    if st=='Desativado': b2s='color:var(--m);opacity:0.55;border-bottom:3px solid transparent;cursor:not-allowed;'
    t='min-height:44px;padding:0 14px;border:0;background:transparent;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;'
    return (f'<div role="tablist" style="display:flex;border-bottom:1px solid var(--b);width:100%"><button role="tab" aria-selected="{str(st!="Ativo").lower()}" style="{t}{"color:var(--t);border-bottom:3px solid var(--p);" if st!="Ativo" else "color:var(--m);border-bottom:3px solid transparent;"}">Época</button>'
            f'<button role="tab" aria-selected="{str(st=="Ativo").lower()}"{" disabled" if st=="Desativado" else ""} style="{t}{b2s}{extra}">Histórico</button></div>')
def row(st):
    td='padding:0 10px;height:40px;border-bottom:1px solid var(--b);font-size:14px;color:var(--t);vertical-align:middle;white-space:nowrap'
    if st=='Erro': return f'<p role="alert" style="margin:0;font-size:14px;color:var(--er);font-weight:700">Não foi possível carregar o ranking. <a href="#" style="color:var(--t)">Tentar de novo</a></p>'
    if st=='Carregamento': return '<div aria-busy="true" style="width:100%;display:flex;flex-direction:column;gap:8px">'+''.join('<span style="display:block;height:14px;background:var(--r)"></span>' for _ in range(3))+'</div>'
    bg={'Foco':'background:var(--r);','Ativo':'background:var(--r);box-shadow:inset 4px 0 0 var(--p);','Desativado':'color:var(--m);'}.get(st,'')
    ol=FOC if st=='Foco' else ''
    return (f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr><th scope="col" style="{td};width:20%;text-align:left;font-size:12px;color:var(--m)">Pos.</th><th scope="col" style="{td};width:50%;text-align:left;font-size:12px;color:var(--m)">Atleta</th><th scope="col" style="{td};width:30%;text-align:right;font-size:12px;color:var(--m)">Pontos</th></tr></thead>'
            f'<tbody><tr><td style="{td};{bg}{ol}font-family:{FN}">14</td><th scope="row" style="{td};{bg}text-align:left">Você</th><td style="{td};{bg}text-align:right;font-family:{FN}">142 380</td></tr></tbody></table>')
def alert(kind):
    col,ttl,txt={'ok':('var(--ok)','Palpite registado','Pontos somados ao desafio.'),'wa':('var(--wa)','Sessão de convidado','O histórico não fica guardado.'),'er':('var(--er)','Erro','Não foi possível enviar o palpite.'),'inf':('var(--inf)','Informação','Novo desafio disponível.')}[kind]
    role='alert' if kind=='er' else 'status'
    return f'<div role="{role}" style="width:100%;box-sizing:border-box;border:2px solid {col};border-left-width:2px;background:var(--r);padding:12px 14px;display:flex;flex-direction:column;gap:2px"><strong style="font-size:14px;color:{col}">{ttl}</strong><span style="font-size:14px;color:var(--t)">{txt}</span></div>'
cell=lambda x: f'<div style="min-height:96px;display:flex;align-items:center;padding:16px;border-right:1px solid var(--b);border-bottom:1px solid var(--b)">{x}</div>'
def grid(name,fn):
    return f'<div style="display:contents"><div style="min-height:96px;display:flex;align-items:center;padding:16px;border-right:1px solid var(--b);border-bottom:1px solid var(--b);font-family:{FH};font-weight:800;font-size:16px;color:var(--t)">{name}</div>'+''.join(cell(fn(s)) for s in STATES)+'</div>'
hdr='<div style="display:contents"><div style="padding:12px 16px;border-bottom:2px solid var(--t)"></div>'+''.join(f'<div style="padding:12px 16px;border-bottom:2px solid var(--t);font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:var(--m)">{s}</div>' for s in STATES)+'</div>'
body=hdr+grid('Botão primário',lambda s:btn('p',s))+grid('Botão secundário',lambda s:btn('s',s))+grid('Botão de perigo',lambda s:btn('d',s))+grid('Campo de texto',lambda s:field(s,1))+grid('Cartão',card)+grid('Separadores',tabs)+grid('Linha de tabela',row)
alerts=''.join(alert(k) for k in ('ok','wa','er','inf'))
notes=('<ul style="margin:0;padding-left:20px;font-size:15px;line-height:23px;color:var(--t)"><li>Foco: anel color.focusRing de 2 px afastado 2 px, só com teclado (:focus-visible).</li><li>Ativo: botão desce 2 px (pressão física); primário escurece. Sem animação com movimento reduzido.</li><li>Desativado: superfície elevada, texto secundário, sem sombra; nunca só opacidade em texto essencial.</li><li>Erro: contorno e mensagem em color.danger, texto explica como corrigir; aria-invalid e role="alert".</li><li>Carregamento: indicador giratório (estático com movimento reduzido) e aria-busy; esqueletos em cartões e tabelas.</li><li>Alvos de toque: 44 px mínimo; botões 52 px.</li></ul>')
html=('<!doctype html>\n<html lang="pt-PT">\n<head>\n<meta charset="utf-8">\n<title>Direção B: componentes e estados</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n'
 f'<link rel="stylesheet" href="{FONTS}">\n<style>\nbody{{margin:0}}\n@keyframes og-spin{{to{{transform:rotate(360deg)}}}}\n@media (prefers-reduced-motion: reduce){{svg{{animation:none!important}}}}\n.t tbody tr:last-child td,.t tbody tr:last-child th{{border-bottom:0}}\n</style>\n</helmet>\n'
 f'<div style="{{{{vars}}}}width:1440px;box-sizing:border-box;padding:56px 64px 64px;background:var(--bg);font-family:\'Atkinson Hyperlegible\', sans-serif;color:var(--t);display:flex;flex-direction:column;gap:28px">'
 f'<header style="display:flex;flex-direction:column;gap:8px;padding-bottom:24px;border-bottom:2px solid var(--t)"><p style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:var(--p)">Direção B · Baliza · Fase 2 · Lote 2</p><h1 style="margin:0;font-family:{FH};font-weight:800;font-size:56px;line-height:60px">Componentes e estados</h1><p style="margin:0;font-size:18px;color:var(--m)">Tema {{{{temaNome}}}} · todos os valores vêm dos tokens aprovados</p></header>'
 f'<section style="background:var(--s);border:2px solid var(--t);display:grid;grid-template-columns:180px repeat(6, minmax(0, 1fr))">{body}</section>'
 f'<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:28px"><section style="background:var(--s);border:2px solid var(--t);padding:24px;display:flex;flex-direction:column;gap:14px"><h2 style="margin:0;font-family:{FH};font-weight:800;font-size:24px">Avisos: sucesso, aviso, erro, informação</h2><div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:12px">{alerts}</div></section>'
 f'<section style="background:var(--s);border:2px solid var(--t);padding:24px;display:flex;flex-direction:column;gap:14px"><h2 style="margin:0;font-family:{FH};font-weight:800;font-size:24px">Regras de estado</h2>{notes}</section></div>'
 '</div>\n</x-dc>\n'
 "<script type=\"text/x-dc\" data-dc-script data-props='"+json.dumps({"tema":{"editor":"enum","options":["claro","escuro"],"default":"claro"},"$preview":{"width":1440,"height":1700}},ensure_ascii=False)+"'>\nclass Component extends DCLogic {\n  renderVals() {\n"
 f"    const L = '{v(L)}';\n    const K = '{v(K)}';\n    const dark = (this.props.tema ?? 'claro') === 'escuro';\n    return {{ vars: dark ? K : L, temaNome: dark ? 'escuro' : 'claro' }};\n  }}\n}}\n</script>\n</body>\n</html>\n")
R='root/project/B2/'
open(R+'Componentes.dc.html','w').write(html)
open(R+'ComponentesEscuro.dc.html','w').write('<!doctype html>\n<html lang="pt-PT">\n<head>\n<meta charset="utf-8">\n<title>Direção B: componentes, tema escuro</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n'+f'<link rel="stylesheet" href="{FONTS}">\n<style>\nbody{{margin:0}}\n</style>\n</helmet>\n<dc-import name="Componentes" tema="escuro" hint-size="1440px,1700px"></dc-import>\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":1440,"height":1700}}}}\'>\nclass Component extends DCLogic {{\n  renderVals() {{ return {{}}; }}\n}}\n</script>\n</body>\n</html>\n')
import json as j
p='root/project/canvas.json';cv=j.load(open(p))
cv['boards']['B2/Componentes.dc.html']=dict(x=0,y=4740,w=1440,h=1700,title='Lote 2 · Componentes (claro)',page='fase2')
cv['boards']['B2/ComponentesEscuro.dc.html']=dict(x=1520,y=4740,w=1440,h=1700,title='Lote 2 · Componentes (escuro)',page='fase2')
cv['order']+=['B2/Componentes.dc.html','B2/ComponentesEscuro.dc.html']
cv['notes']['lote2']=dict(x=0,y=4480,text='Fase 2 · Lote 2 · Componentes',kind='title1',maxW=2960,page='fase2')
j.dump(cv,open(p,'w'),ensure_ascii=False,indent=1)
print(len(html))
