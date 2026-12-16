import json
g=open('gen.py').read(); exec(g[:g.index('# ---------- directions')])
exec(g[g.index('PHOTO=('):g.index('def ecras(d):')])
FONTS='https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Atkinson+Hyperlegible:wght@400;700&family=JetBrains+Mono:wght@500;700&display=swap'
FH="'Archivo', sans-serif";FB="'Atkinson Hyperlegible', sans-serif";FN="'JetBrains Mono', monospace"
LT=dict(bg='#E4E2DC',s='#FFFFFF',r='#F3F2EF',t='#111111',m='#575550',p='#C2410C',op='#FFFFFF',a='#FF6A13',b='#8A8780',ok='#1A7F37',wa='#8A5A00',er='#B91C1C',inf='#1D4ED8',od='#FFFFFF',fr='#111111',sec='#111111')
KT=dict(bg='#000000',s='#0F0F0E',r='#1C1B19',t='#F5F4F0',m='#ABA89F',p='#FF7A3D',op='#111111',a='#FF6A13',b='#6B6862',ok='#4ADE80',wa='#FBBF24',er='#F87171',inf='#7AA7FF',od='#111111',fr='#F5F4F0',sec='#F5F4F0')
LOGO_L='/_blob/61cc9455686e5dfd5b2325d45f64af3c';LOGO_D='/_blob/188ea60b91d3ce64838c13a61ef794e0'
N=f'font-family:{FN};font-weight:700;font-variant-numeric:tabular-nums'
H=f'font-family:{FH};font-weight:800'
B='min-height:52px;padding:0 22px;font-family:'+FH+';font-weight:800;font-size:16px;border-radius:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;'
bp=lambda t,w='': f'<button style="{B}background:var(--p);color:var(--op);border:2px solid var(--p);{w}">{t}</button>'
bs=lambda t,w='': f'<button style="{B}background:transparent;color:var(--t);border:2px solid var(--t);{w}">{t}</button>'
bd=lambda t,w='': f'<button style="{B}background:var(--er);color:var(--od);border:2px solid var(--er);{w}">{t}</button>'
ib='width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:2px solid var(--b);background:var(--r);color:var(--t);padding:0;cursor:pointer;border-radius:0'
UID=[0]
def fld(lab,val='',typ='text',help=''):
    UID[0]+=1;i=f'c{UID[0]}'
    h=f'<span style="font-size:13px;color:var(--m)">{help}</span>' if help else ''
    return f'<div style="display:flex;flex-direction:column;gap:6px"><label for="{i}" style="font-size:14px;font-weight:700">{lab}</label><input id="{i}" type="{typ}" value="{val}" style="box-sizing:border-box;width:100%;min-height:48px;padding:0 12px;border:2px solid var(--b);background:var(--r);color:var(--t);font-family:inherit;font-size:16px;border-radius:0">{h}</div>'
def sel(lab,val):
    UID[0]+=1;i=f'c{UID[0]}'
    return f'<div style="display:flex;flex-direction:column;gap:6px"><label for="{i}" style="font-size:14px;font-weight:700">{lab}</label><select id="{i}" style="min-height:48px;padding:0 12px;border:2px solid var(--b);background:var(--r);color:var(--t);font-family:inherit;font-size:16px;border-radius:0"><option>{val}</option></select></div>'
def tabs(items,on=0):
    return '<div role="tablist" style="display:flex;border-bottom:1px solid var(--b)">'+''.join(f'<button role="tab" aria-selected="{str(i==on).lower()}" style="min-height:44px;padding:0 14px;border:0;background:transparent;border-bottom:3px solid {"var(--p)" if i==on else "transparent"};color:{"var(--t)" if i==on else "var(--m)"};font-family:inherit;font-size:15px;font-weight:700;cursor:pointer">{t}</button>' for i,t in enumerate(items))+'</div>'
def table(cols,rows,num=()):
    td='padding:0 12px;height:44px;border-bottom:1px solid var(--b);font-size:14px;color:var(--t);vertical-align:middle;white-space:nowrap'
    th='padding:0 12px;height:40px;border-bottom:2px solid var(--t);font-size:12px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:0.05em;vertical-align:middle'
    w=100//len(cols)
    h=''.join(f'<th scope="col" style="{th};width:{w}%;text-align:{"right" if i in num else "left"}">{c}</th>' for i,c in enumerate(cols))
    b=''.join('<tr>'+''.join((f'<th scope="row" style="{td};text-align:left;font-weight:700">{c}</th>' if i==0 else f'<td style="{td};text-align:{"right" if i in num else "left"};{N+";font-weight:500" if i in num else ""}">{c}</td>') for i,c in enumerate(r))+'</tr>' for r in rows)
    return f'<table class="t" style="width:100%;border-collapse:separate;border-spacing:0;overflow:clip"><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table>'
chip=lambda t,c='var(--m)': f'<span style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:{c}"><span style="width:8px;height:8px;border-radius:9999px;background:{c}"></span>{t}</span>'
card=lambda inner,pad=20,extra='': f'<section style="background:var(--s);border:2px solid var(--t);padding:{pad}px;display:flex;flex-direction:column;gap:12px;{extra}">{inner}</section>'
kpi=lambda l,v,u='',c='var(--t)': f'<div style="display:flex;flex-direction:column;gap:2px;padding:14px;border:2px solid var(--b);background:var(--r)"><span style="font-size:12px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">{l}</span><span style="{N};font-size:30px;line-height:36px;color:{c}">{v}<span style="font-size:15px;color:var(--m);margin-left:4px">{u}</span></span></div>'
h1=lambda t,sz=32: f'<h2 style="margin:0;{H};font-size:{sz}px;line-height:1.1;color:var(--t)">{t}</h2>'
sub=lambda t: f'<p style="margin:0;font-size:15px;color:var(--m)">{t}</p>'
mapimg=lambda w,h,pos='50% 50%': f'<img src="{MAP}" alt="Mapa de orientação (exemplo)" style="width:{w}px;height:{h}px;object-fit:cover;object-position:{pos};display:block">'
G=lambda x,y: flag(x,y,'#FF6A13'); T=lambda x,y: ring(x,y,'#111111',r=14,w=4); LN=lambda a,b,c,d: line(a,b,c,d,'#111111','2 6')
# --- shells
NAVM=['Jogar','Desafios','Rankings','Perfil']
def phone(content,top='',nav=None):
    bn=''
    if nav is not None:
        bn='<nav aria-label="Principal" style="height:64px;flex:none;display:flex;border-top:2px solid var(--t);background:var(--s)">'+''.join(f'<a href="#" style="flex:1;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;text-decoration:none;color:{"var(--t)" if i==nav else "var(--m)"};border-top:3px solid {"var(--p)" if i==nav else "transparent"}">{t}</a>' for i,t in enumerate(NAVM))+'</nav>'
    return f'<div style="width:360px;height:760px;flex:none;border-radius:32px;overflow:hidden;background:var(--s);border:1px solid var(--b);box-shadow:0 12px 32px rgba(0,0,0,0.18);display:flex;flex-direction:column">{top}<div style="flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column">{content}</div>{bn}</div>'
def mtop(title,back=False,right=''):
    l=f'<button aria-label="Voltar" style="{ib};border:0;background:transparent">{icon("<path d=\"M15 6l-6 6 6 6\"/>")}</button>' if back else f'<img src="{{{{logoSym}}}}" alt="OriGuesser" style="width:28px;height:28px;margin-left:12px">'
    return f'<div style="height:56px;flex:none;display:flex;align-items:center;gap:8px;padding:0 6px;border-bottom:2px solid var(--t)">{l}<span style="flex:1;{H};font-size:18px;color:var(--t)">{title}</span>{right}</div>'
DNAV=['Desafios','Rankings','Histórico','Estatísticas']
def desk(content,on=-1,admin=None):
    hdr=(f'<header style="height:64px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 40px;border-bottom:2px solid var(--t)"><div style="display:flex;align-items:center;gap:48px"><img src="{{{{logo}}}}" alt="OriGuesser" style="height:26px">'
         +('<nav aria-label="Principal" style="display:flex;gap:28px">'+''.join(f'<a href="#" style="display:flex;align-items:center;height:64px;font-weight:700;font-size:15px;text-decoration:none;color:{"var(--t)" if i==on else "var(--m)"};border-bottom:3px solid {"var(--p)" if i==on else "transparent"}">{t}</a>' for i,t in enumerate(DNAV))+'</nav>' if admin is None else f'<span style="font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:var(--p)">Administração</span>')
         +f'</div><div style="display:flex;align-items:center;gap:12px">{bp("Jogar","min-height:44px") if admin is None else ""}<a href="#" aria-label="Conta" style="width:44px;height:44px;border:2px solid var(--t);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--t);text-decoration:none">IC</a></div></header>')
    if admin is not None:
        side='<nav aria-label="Administração" style="width:220px;flex:none;border-right:2px solid var(--t);padding:16px 0;display:flex;flex-direction:column">'+''.join(f'<a href="#" style="display:flex;align-items:center;min-height:44px;padding:0 20px;font-weight:700;font-size:15px;text-decoration:none;color:{"var(--t)" if i==admin else "var(--m)"};background:{"var(--r)" if i==admin else "transparent"};border-left:4px solid {"var(--p)" if i==admin else "transparent"}">{t}</a>' for i,t in enumerate(ADM))+'</nav>'
        body=f'<div style="flex:1;display:flex;min-height:0">{side}<div style="flex:1;min-width:0;padding:28px 32px;display:flex;flex-direction:column;gap:18px;overflow:hidden">{content}</div></div>'
    else: body=f'<div style="flex:1;min-height:0;padding:32px 40px;display:flex;flex-direction:column;gap:20px;overflow:hidden">{content}</div>'
    return f'<div style="width:1440px;height:900px;flex:none;background:var(--s);border:1px solid var(--b);overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.18);display:flex;flex-direction:column">{hdr}{body}</div>'
ADM=['Mapas','Alinhamento','Fotografias','Moderação','Desafios','Clubes','Utilizadores']
cap=lambda t: f'<p style="margin:0 0 10px;font-size:13px;font-weight:700;color:var(--m);letter-spacing:0.05em;text-transform:uppercase">{t}</p>'
def screenrow(name,m,d):
    return f'<div style="display:flex;flex-direction:column;gap:12px"><h2 style="margin:0;{H};font-size:28px;color:var(--t)">{name}</h2><div style="display:flex;gap:40px;align-items:flex-start"><div>{cap("Telemóvel 360 px")}{m}</div><div>{cap("Computador 1440 px")}{d}</div></div></div>'
# ---------- LOTE 3 ----------
def timer(): return f'<div style="display:flex;align-items:center;gap:6px;color:var(--t)">{icon(I_CLK,20)}<span style="{N};font-size:20px">00:42</span></div>'
prog=lambda: '<div style="display:flex;gap:4px">'+''.join(f'<span style="flex:1;height:4px;background:{"var(--p)" if i<3 else "var(--b)"}"></span>' for i in range(5))+'</div>'
rlab=f'<span style="display:flex;align-items:baseline;gap:6px"><span style="font-size:12px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">Ronda</span><span style="{N};font-size:22px;color:var(--t)">3/5</span></span>'
def zoom(): return f'<div style="position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:8px"><button aria-label="Aproximar" style="{ib}">{icon(I_PLUS)}</button><button aria-label="Afastar" style="{ib}">{icon(I_MIN)}</button></div>'
def ronda():
    top=f'<div style="height:56px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 16px;border-bottom:2px solid var(--t)">{rlab}{timer()}<button aria-label="Sair da ronda" style="{ib};border:0;background:transparent">{icon(I_X)}</button></div>'
    m=phone(f'<div style="padding:8px 16px 0">{prog()}</div><div style="margin-top:8px;position:relative;height:200px;flex:none">{PHOTO}<button aria-label="Ampliar fotografia" style="{ib};position:absolute;right:10px;bottom:10px;background:rgba(17,17,17,0.72);border:0;color:#FFF">{icon(I_EXP,20)}</button></div>'
        f'<div style="position:relative;flex:1;overflow:hidden;border-top:2px solid var(--t)">{mapimg(360,400)}<svg width="360" height="400" viewBox="0 0 360 400" aria-hidden="true" style="position:absolute;inset:0">{G(196,214)}</svg>{zoom()}<p style="position:absolute;left:12px;top:12px;margin:0;padding:6px 10px;background:var(--s);border:2px solid var(--t);font-size:13px;font-weight:700">Toque para mover o palpite</p></div>'
        f'<div style="padding:12px 16px;border-top:2px solid var(--t)">{bp("Confirmar palpite","width:100%")}</div>',top)
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:center">{rlab}<div style="width:360px">{prog()}</div>{timer()}</div>'
        f'<div style="flex:1;display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:24px;min-height:0"><div style="position:relative;border:2px solid var(--t);overflow:hidden;display:flex;align-items:center;justify-content:center;background:#C9DDE8"><svg viewBox="0 0 360 200" width="100%" role="img" aria-label="Fotografia de exemplo" style="display:block">{PHOTO[PHOTO.index(">")+1:]}</div>'
        f'<div style="position:relative;border:2px solid var(--t);overflow:hidden">{mapimg(640,640)}<svg width="640" height="640" viewBox="0 0 640 640" aria-hidden="true" style="position:absolute;inset:0">{G(330,330)}</svg>{zoom()}</div></div>'
        f'<div style="display:flex;justify-content:space-between;align-items:center">{sub("Arraste o mapa e toque onde julga que a fotografia foi tirada. Atalho: Enter confirma.")}{bp("Confirmar palpite","min-width:280px")}</div>')
    return screenrow('Ecrã de ronda',m,d)
def legend(): return f'<div style="position:absolute;left:12px;bottom:12px;display:flex;gap:12px;padding:6px 10px;background:var(--s);border:2px solid var(--t);font-size:12px;font-weight:700"><span style="display:flex;align-items:center;gap:4px"><svg width="20" height="26" viewBox="0 0 40 52" aria-hidden="true">{G(20,46)}</svg>Palpite</span><span style="display:flex;align-items:center;gap:4px"><svg width="22" height="22" viewBox="0 0 40 40" aria-hidden="true">{T(20,20)}</svg>Local correto</span></div>'
def stat(l,v,u,c='var(--t)',sz=48): return f'<div style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:13px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">{l}</span><span style="{N};font-size:{sz}px;line-height:1.1;color:{c}">{v}<span style="font-size:20px;margin-left:4px;color:var(--m)">{u}</span></span></div>'
bar=lambda pct: f'<div style="height:8px;background:var(--r);border:1px solid var(--b)"><div style="width:{pct}%;height:100%;background:var(--a)"></div></div>'
def resultado():
    top=f'<div style="height:56px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 16px;border-bottom:2px solid var(--t)">{rlab}<span style="font-size:14px;font-weight:700;color:var(--ok)">Muito perto</span><button aria-label="Sair" style="{ib};border:0;background:transparent">{icon(I_X)}</button></div>'
    m=phone(f'<div style="position:relative;height:400px;flex:none;overflow:hidden">{mapimg(360,400,"30% 40%")}<svg width="360" height="400" viewBox="0 0 360 400" aria-hidden="true" style="position:absolute;inset:0">{LN(118,150,232,262)}{T(118,150)}{G(232,262)}</svg>{legend()}</div>'
        f'<div style="flex:1;display:flex;flex-direction:column;gap:14px;padding:18px 16px 16px;border-top:2px solid var(--t)"><div style="display:flex;gap:16px">{stat("Distância","38","m")}{stat("Pontos","4 620","","var(--p)")}</div>{bar(92)}<div style="display:flex;justify-content:space-between;font-size:13px;color:var(--m)"><span>de 5 000 possíveis</span><span style="{N};font-size:13px;color:var(--t)">Tempo 00:42</span></div><div style="margin-top:auto">{bp("Ronda seguinte","width:100%")}</div></div>',top)
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:center">{rlab}<span style="font-size:16px;font-weight:700;color:var(--ok)">Muito perto</span></div><div style="flex:1;display:grid;grid-template-columns:minmax(0, 1fr) 380px;gap:24px;min-height:0">'
        f'<div style="position:relative;border:2px solid var(--t);overflow:hidden">{mapimg(940,660,"30% 40%")}<svg width="940" height="660" viewBox="0 0 940 660" aria-hidden="true" style="position:absolute;inset:0">{LN(360,240,560,420)}{T(360,240)}{G(560,420)}</svg>{legend()}</div>'
        f'<div style="display:flex;flex-direction:column;gap:20px;padding:24px;border:2px solid var(--t);box-shadow:4px 4px 0 var(--a)">{stat("Distância","38","m")}{stat("Pontos","4 620","","var(--p)")}{bar(92)}<p style="margin:0;font-size:14px;color:var(--m)">de 5 000 pontos possíveis · tempo <span style="{N};font-size:14px;color:var(--t)">00:42</span></p><div style="margin-top:auto">{bp("Ronda seguinte","width:100%")}</div></div></div>')
    return screenrow('Resultado da ronda',m,d)
RND=[('1','12 m','4 940','00:31'),('2','85 m','3 410','01:12'),('3','38 m','4 620','00:42'),('4','4 m','4 990','00:25'),('5','160 m','2 380','01:40')]
def resumo():
    tb=table(['Ronda','Distância','Pontos'],[r[:3] for r in RND],(1,2))
    m=phone(f'<div style="padding:20px 16px;display:flex;flex-direction:column;gap:16px"><div style="border:2px solid var(--t);box-shadow:4px 4px 0 var(--a);padding:16px;display:flex;flex-direction:column;gap:4px"><span style="font-size:13px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">Total</span><span style="{N};font-size:52px;line-height:56px;color:var(--p)">20 340</span><span style="font-size:14px;color:var(--m)">de 25 000 · 12.º lugar no desafio</span></div>{tb}<div style="display:flex;flex-direction:column;gap:10px">{bp("Jogar novamente","width:100%")}{bs("Ver ranking","width:100%")}</div></div>',mtop('Resumo final',right=f'<button aria-label="Fechar" style="{ib};border:0;background:transparent">{icon(I_X)}</button>'))
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:flex-end">{h1("Resumo final · Desafio semanal, Baixa",36)}{sub("Dados de exemplo")}</div><div style="display:grid;grid-template-columns:380px minmax(0, 1fr);gap:28px">'
        f'<div style="display:flex;flex-direction:column;gap:16px"><div style="border:2px solid var(--t);box-shadow:4px 4px 0 var(--a);padding:24px;display:flex;flex-direction:column;gap:6px"><span style="font-size:13px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:0.06em">Total</span><span style="{N};font-size:64px;line-height:68px;color:var(--p)">20 340</span><span style="font-size:15px;color:var(--m)">de 25 000 pontos · 12.º lugar</span></div>'
        f'<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:12px">{kpi("Distância média","60","m")}{kpi("Tempo total","04:30")}</div>{bp("Jogar novamente","width:100%")}{bs("Ver ranking","width:100%")}</div>'
        f'<div>{table(["Ronda","Distância","Pontos","Tempo"],RND,(1,2,3))}</div></div>')
    return screenrow('Resumo final',m,d)
# ---------- LOTE 4 ----------
def entrada():
    form=lambda: (tabs(['E-mail e palavra-passe','Ligação mágica'],0)+fld('E-mail','nome@exemplo.pt','email')+fld('Palavra-passe','••••••••','password')
                 +f'<a href="#" style="font-size:14px;font-weight:700;color:var(--t)">Esqueci-me da palavra-passe</a>'+bp('Entrar','width:100%')
                 +f'<div style="display:flex;align-items:center;gap:12px;color:var(--m);font-size:13px"><span style="flex:1;height:1px;background:var(--b)"></span>ou<span style="flex:1;height:1px;background:var(--b)"></span></div>'
                 +bs('Jogar como convidado','width:100%')+'<p style="margin:0;font-size:13px;color:var(--m)">Como convidado, os resultados não ficam guardados.</p>')
    m=phone(f'<div style="padding:28px 16px;display:flex;flex-direction:column;gap:14px"><img src="{{{{logo}}}}" alt="OriGuesser" style="height:30px;align-self:flex-start">{h1("Entrar",28)}{form()}</div>')
    d=f'<div style="width:1440px;height:900px;flex:none;display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));border:1px solid var(--b);box-shadow:0 12px 32px rgba(0,0,0,0.18);overflow:hidden"><div style="background:#111111;color:#F5F4F0;padding:64px;display:flex;flex-direction:column;justify-content:space-between"><img src="{LOGO_D}" alt="OriGuesser" style="height:40px;align-self:flex-start"><div style="display:flex;flex-direction:column;gap:16px"><svg width="200" height="200" viewBox="0 0 48 48" aria-hidden="true"><path d="M5 5h38v38H5z" fill="#F5F4F0"/><path d="M9 9h30v30H9z" fill="#FFFFFF"/><path d="M39 9v30H9z" fill="#FF6A13"/></svg><p style="margin:0;{H};font-size:44px;line-height:48px">Onde foi tirada esta fotografia?</p><p style="margin:0;font-size:18px;color:#ABA89F">Treino de leitura de mapa para atletas, treinadores e clubes.</p></div><span></span></div><div style="background:var(--s);color:var(--t);display:flex;align-items:center;justify-content:center"><div style="width:420px;display:flex;flex-direction:column;gap:14px">{h1("Entrar",36)}{form()}</div></div></div>'
    return screenrow('Entrada',m,d)
def conta():
    f=lambda: fld('Nome','Inês Carvalho')+fld('E-mail','ines@exemplo.pt','email')+sel('Clube','Clube Norte')+sel('Idioma','Português (Portugal)')+sel('Tema','Automático')
    m=phone(f'<div style="padding:20px 16px;display:flex;flex-direction:column;gap:14px">{f()}{bp("Guardar alterações","width:100%")}{bs("Alterar palavra-passe","width:100%")}</div>',mtop('Conta',True),3)
    d=desk(f'{h1("Conta",36)}<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:28px;max-width:1100px">{card(h1("Dados pessoais",22)+f()+"<div style=\"display:flex;gap:12px\">"+bp("Guardar alterações")+bs("Cancelar")+"</div>",24)}'
           f'<div style="display:flex;flex-direction:column;gap:28px">{card(h1("Segurança",22)+fld("Palavra-passe atual","••••••••","password")+fld("Nova palavra-passe","","password","Mínimo de 12 caracteres.")+bs("Alterar palavra-passe"),24)}{card(h1("Eliminar conta",22)+sub("Apaga o perfil, o histórico e as estatísticas. Não pode ser desfeito.")+bd("Eliminar conta"),24,"border-color:var(--er)")}</div></div>')
    return screenrow('Conta',m,d)
CH=[('Desafio semanal · Baixa','5 rondas · termina em 3 dias','Ativo'),('Parque da Cidade','8 rondas · termina em 9 dias','Ativo'),('Campus universitário','5 rondas · terminou a 2 de dezembro','Terminado')]
def chcard(t,s,st,big=False):
    c='var(--ok)' if st=='Ativo' else 'var(--m)'
    return f'<a href="#" style="text-decoration:none;color:var(--t);border:2px solid var(--t);background:var(--s);padding:16px;display:flex;flex-direction:column;gap:6px;{"box-shadow:4px 4px 0 var(--a);" if big else ""}">{chip(st,c)}<span style="{H};font-size:{22 if big else 18}px">{t}</span><span style="font-size:14px;color:var(--m)">{s}</span></a>'
def perfil():
    head=lambda sz: f'<div style="display:flex;align-items:center;gap:16px"><span style="width:{sz}px;height:{sz}px;flex:none;background:#111111;color:#FF6A13;{H};font-size:{sz//2.6:.0f}px;display:flex;align-items:center;justify-content:center">IC</span><div><p style="margin:0;{H};font-size:{sz//3}px">Inês Carvalho</p><p style="margin:0;font-size:14px;color:var(--m)">Clube Norte · desde março de 2026</p></div></div>'
    ks=lambda: kpi('Rondas','248')+kpi('Média','4 712','pts')+kpi('Melhor','4 998','pts')+kpi('Posição','1.º')
    m=phone(f'<div style="padding:20px 16px;display:flex;flex-direction:column;gap:16px">{head(72)}<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:10px">{ks()}</div>{h1("Últimos desafios",18)}{chcard(*CH[0])}{chcard(*CH[2])}</div>',mtop('Perfil público',True),3)
    d=desk(f'{head(96)}<div style="display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));gap:16px">{ks()}</div>{h1("Últimos desafios",22)}<div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:16px">{"".join(chcard(*c) for c in CH)}</div>')
    return screenrow('Perfil público',m,d)
def desafios():
    m=phone(f'<div style="padding:12px 16px;display:flex;flex-direction:column;gap:12px">{tabs(["Ativos","Terminados"])}{chcard(*CH[0],big=True)}{chcard(*CH[1])}{chcard(*CH[2])}</div>',mtop('Desafios'),1)
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:flex-end">{h1("Desafios",40)}{tabs(["Ativos","Terminados","Do meu clube"])}</div><div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:20px">{chcard(*CH[0],big=True)}{chcard(*CH[1])}{chcard(*CH[2])}</div>',0)
    return screenrow('Lista de desafios',m,d)
RK=[('1','Inês Carvalho','Clube Norte','48','229 180'),('2','Rui Matos','Clube Centro','52','228 176'),('3','Marta Sousa','Clube Sul','45','218 295'),('4','Tiago Ferreira','Clube Ilhas','50','208 500'),('5','Beatriz Lopes','Clube Norte','41','196 882'),('6','João Pinto','Clube Centro','44','188 980'),('7','Sofia Almeida','Clube Sul','39','179 790'),('8','Duarte Gomes','Clube Ilhas','42','172 410')]
def rankings():
    mt='<ol style="margin:0;padding:0;list-style:none">'+''.join(f'<li style="display:flex;align-items:center;gap:12px;min-height:52px;border-bottom:1px solid var(--b)"><span style="{N};width:28px;color:{"var(--p)" if i<3 else "var(--t)"}">{r[0]}</span><span style="flex:1"><span style="display:block;font-weight:700">{r[1]}</span><span style="font-size:13px;color:var(--m)">{r[2]}</span></span><span style="{N};font-weight:500">{r[4]}</span></li>' for i,r in enumerate(RK[:7]))+'</ol>'
    m=phone(f'<div style="padding:12px 16px;display:flex;flex-direction:column;gap:10px">{tabs(["Época 2026/27","Histórico"])}{mt}</div>',mtop('Rankings'),2)
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:flex-end">{h1("Rankings",40)}{tabs(["Época 2026/27","Histórico"])}</div><div style="display:flex;gap:16px;align-items:flex-end">{sel("Escalão","Todos")}{sel("Clube","Todos")}</div>{table(["Pos.","Atleta","Clube","Rondas","Pontos"],[(r[0],r[1],r[2],r[3],r[4]) for r in RK],(3,4))}',1)
    return screenrow('Rankings',m,d)
HI=[('12 dez. 2026','Desafio semanal · Baixa','5','20 340','60 m'),('5 dez. 2026','Parque da Cidade','8','31 200','74 m'),('28 nov. 2026','Campus universitário','5','19 870','81 m'),('21 nov. 2026','Treino livre','10','41 050','55 m')]
def historico():
    ml='<ul style="margin:0;padding:0;list-style:none">'+''.join(f'<li style="min-height:64px;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid var(--b);gap:2px"><span style="display:flex;justify-content:space-between"><span style="font-weight:700">{h[1]}</span><span style="{N}">{h[3]}</span></span><span style="font-size:13px;color:var(--m)">{h[0]} · {h[2]} rondas · média {h[4]}</span></li>' for h in HI)+'</ul>'
    m=phone(f'<div style="padding:12px 16px">{ml}</div>',mtop('Histórico'),3)
    d=desk(f'{h1("Histórico",40)}{table(["Data","Desafio","Rondas","Pontos","Distância média"],[(h[0],h[1],h[2],h[3],h[4]) for h in HI],(2,3,4))}',2)
    return screenrow('Histórico',m,d)
def chart(w,h):
    vals=[3980,4120,4050,4310,4280,4520,4610,4712];lab=['S43','S44','S45','S46','S47','S48','S49','S50']
    mx=5000;bw=(w-60)/len(vals)
    s=f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="Média de pontos por semana, a subir de 3 980 para 4 712">'
    for gv in (0,2500,5000):
        y=h-30-(h-50)*gv/mx; s+=f'<path d="M50 {y:.0f}H{w}" stroke="var(--b)" stroke-width="1"/><text x="44" y="{y+4:.0f}" text-anchor="end" font-size="11" fill="var(--m)" font-family="JetBrains Mono">{gv}</text>'
    for i,v in enumerate(vals):
        bh=(h-50)*v/mx;x=55+i*bw
        s+=f'<rect x="{x:.0f}" y="{h-30-bh:.0f}" width="{bw-10:.0f}" height="{bh:.0f}" fill="{"var(--a)" if i==len(vals)-1 else "var(--t)"}"/><text x="{x+(bw-10)/2:.0f}" y="{h-12}" text-anchor="middle" font-size="11" fill="var(--m)" font-family="JetBrains Mono">{lab[i]}</text>'
    return s+'</svg>'
def estat():
    ks=lambda: kpi('Rondas','248')+kpi('Média','4 712','pts')+kpi('Distância mediana','41','m')+kpi('Tempo médio','00:48')
    m=phone(f'<div style="padding:16px;display:flex;flex-direction:column;gap:12px"><div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:10px">{ks()}</div>{h1("Média por semana",18)}{chart(328,200)}</div>',mtop('Estatísticas'),3)
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:flex-end">{h1("Estatísticas pessoais",40)}{tabs(["Época","Histórico"])}</div><div style="display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));gap:16px">{ks()}</div>{card(h1("Média de pontos por semana",22)+chart(1300,360),20)}',3)
    return screenrow('Estatísticas',m,d)
# ---------- LOTE 5 ----------
def admmob(title,items):
    li='<ul style="margin:0;padding:0;list-style:none">'+''.join(f'<li style="min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid var(--b)"><span style="display:flex;flex-direction:column"><span style="font-weight:700">{a}</span><span style="font-size:13px;color:var(--m)">{b}</span></span>{c}</li>' for a,b,c in items)+'</ul>'
    return phone(f'<div style="padding:12px 16px;display:flex;flex-direction:column;gap:12px"><p style="margin:0;font-size:13px;color:var(--m)">Administração · versão compacta para consulta e ações rápidas; a edição completa faz-se no computador.</p>{li}</div>',mtop(title,True))
ST={'Publicado':'var(--ok)','Rascunho':'var(--m)','Por alinhar':'var(--wa)','Pendente':'var(--wa)','Ativo':'var(--ok)','Suspenso':'var(--er)'}
c_=lambda s: chip(s,ST.get(s,'var(--m)'))
def a_mapas():
    rows=[('Baixa de Lisboa','1:4 000','ISSprOM 2019-2',c_('Publicado')),('Parque da Cidade','1:4 000','ISSprOM 2019-2',c_('Por alinhar')),('Campus universitário','1:3 000','ISSprOM 2019-2',c_('Rascunho'))]
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:center">{h1("Mapas")}{bp("Carregar mapa","min-height:44px")}</div>{table(["Nome","Escala","Norma","Estado"],rows)}',admin=0)
    return screenrow('Administração · Mapas',admmob('Mapas',[(r[0],r[1],r[3]) for r in rows]),d)
def a_alin():
    pts=[(120,140),(480,120),(300,420),(560,480)]
    mk=''.join(f'<circle cx="{x}" cy="{y}" r="12" fill="none" stroke="#111" stroke-width="7"/><circle cx="{x}" cy="{y}" r="12" fill="none" stroke="#FFF" stroke-width="5"/><circle cx="{x}" cy="{y}" r="12" fill="none" stroke="#FF6A13" stroke-width="2.5"/><text x="{x+16}" y="{y-14}" font-size="16" font-weight="700" fill="#111" stroke="#FFF" stroke-width="4" paint-order="stroke" font-family="JetBrains Mono">{i+1}</text>' for i,(x,y) in enumerate(pts))
    rows=[(str(i+1),f'{x}, {y}',f'38,71{i}2 N, 9,13{i}8 O',f'{[1.4,2.8,1.9,2.2][i]:.1f} m'.replace('.',',')) for i,(x,y) in enumerate(pts)]
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:center">{h1("Alinhamento · Parque da Cidade")}<div style="display:flex;gap:12px">{bs("Adicionar ponto","min-height:44px")}{bp("Guardar alinhamento","min-height:44px")}</div></div>'
           f'<div style="flex:1;display:grid;grid-template-columns:minmax(0, 1fr) 460px;gap:20px;min-height:0"><div style="position:relative;border:2px solid var(--t);overflow:hidden">{mapimg(700,640)}<svg width="700" height="640" viewBox="0 0 700 640" aria-hidden="true" style="position:absolute;inset:0">{mk}</svg>{zoom()}</div>'
           f'<div style="display:flex;flex-direction:column;gap:14px">{table(["Ponto","Imagem (px)","Coordenadas","Erro"],rows,(3,))}<div style="padding:14px;border:2px solid var(--ok);background:var(--r)"><strong style="color:var(--ok)">Erro médio 2,1 m</strong><p style="margin:4px 0 0;font-size:14px">Abaixo do limite de 5 m. Mínimo de 3 pontos bem distribuídos.</p></div></div></div>',admin=1)
    m=admmob('Alinhamento',[(f'Ponto {r[0]}',r[2],f'<span style="{N};font-size:14px">{r[3]}</span>') for r in rows])
    return screenrow('Administração · Alinhamento de mapas',m,d)
def a_foto():
    blur='<rect x="208" y="118" width="40" height="22" fill="rgba(160,160,160,0.85)" stroke="#FF6A13" stroke-width="2" stroke-dasharray="4 3"/><rect x="282" y="132" width="34" height="34" fill="rgba(160,160,160,0.85)" stroke="#FF6A13" stroke-width="2" stroke-dasharray="4 3"/>'
    ph=PHOTO.replace('<svg viewBox="0 0 360 200" width="360" height="200"','<svg viewBox="0 0 360 200" width="760" height="422"').replace('</svg>',blur+'</svg>')
    rows=[('1','Rosto','Automática',c_('Pendente')),('2','Matrícula','Manual',c_('Publicado'))]
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:center">{h1("Fotografia #1042 · Baixa")}<div style="display:flex;gap:12px">{bs("Adicionar desfocagem","min-height:44px")}{bp("Aprovar fotografia","min-height:44px")}</div></div>'
           f'<div style="display:grid;grid-template-columns:760px minmax(0, 1fr);gap:20px"><div style="border:2px solid var(--t)">{ph}</div><div style="display:flex;flex-direction:column;gap:14px">{table(["Zona","Tipo","Origem","Estado"],rows)}<p style="margin:0;font-size:14px;color:var(--m)">Desfocar rostos, matrículas e números de porta antes de publicar. A versão original nunca é mostrada aos jogadores.</p>{sel("Mapa e local","Baixa de Lisboa · marcado")}</div></div>',admin=2)
    m=admmob('Fotografias',[('#1042 · Baixa','2 zonas desfocadas',c_('Pendente')),('#1041 · Baixa','1 zona desfocada',c_('Publicado')),('#1039 · Parque','sem zonas',c_('Rascunho'))])
    return screenrow('Administração · Fotografias com desfocagem',m,d)
def a_mod():
    act='<span style="display:flex;gap:8px"><button style="min-height:36px;padding:0 12px;border:2px solid var(--t);background:transparent;color:var(--t);font-weight:700;font-family:inherit">Aprovar</button><button style="min-height:36px;padding:0 12px;border:2px solid var(--er);background:transparent;color:var(--er);font-weight:700;font-family:inherit">Remover</button></span>'
    rows=[('Fotografia #1037','Pessoa identificável','3 denúncias',act),('Nome de utilizador','Linguagem ofensiva','1 denúncia',act),('Fotografia #0998','Local errado','2 denúncias',act)]
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:center">{h1("Moderação")}{tabs(["Pendentes (3)","Resolvidos"])}</div>{table(["Elemento","Motivo","Denúncias","Ações"],rows)}',admin=3)
    m=admmob('Moderação',[(r[0],r[1],c_('Pendente')) for r in rows])
    return screenrow('Administração · Moderação',m,d)
def a_des():
    d=desk(f'{h1("Novo desafio")}<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:28px"><div style="display:flex;flex-direction:column;gap:14px">{fld("Nome","Desafio semanal · Baixa")}{sel("Mapa","Baixa de Lisboa")}{fld("Número de rondas","5","number")}<div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:12px">{fld("Início","2026-12-14","date")}{fld("Fim","2026-12-20","date")}</div>{sel("Cronómetro","Opcional, 90 s por ronda")}<div style="display:flex;gap:12px">{bp("Publicar desafio")}{bs("Guardar rascunho")}</div></div>'
           f'<div>{table(["Desafio","Rondas","Estado"],[("Desafio semanal · Baixa","5",c_("Publicado")),("Parque da Cidade","8",c_("Publicado")),("Natal no campus","5",c_("Rascunho"))])}</div></div>',admin=4)
    m=admmob('Desafios',[('Desafio semanal · Baixa','5 rondas',c_('Publicado')),('Parque da Cidade','8 rondas',c_('Publicado')),('Natal no campus','5 rondas',c_('Rascunho'))])
    return screenrow('Administração · Desafios',m,d)
def a_clubes():
    rows=[('Clube Norte','42','3',c_('Ativo')),('Clube Centro','37','2',c_('Ativo')),('Clube Sul','29','2',c_('Ativo')),('Clube Ilhas','18','1',c_('Ativo'))]
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:center">{h1("Clubes")}{bp("Novo clube","min-height:44px")}</div>{table(["Clube","Atletas","Treinadores","Estado"],rows,(1,2))}',admin=5)
    return screenrow('Administração · Clubes',admmob('Clubes',[(r[0],f'{r[1]} atletas',r[3]) for r in rows]),d)
def a_users():
    rows=[('Inês Carvalho','ines@exemplo.pt','Atleta',c_('Ativo')),('Rui Matos','rui@exemplo.pt','Treinador',c_('Ativo')),('Convidado 8F2A','sem e-mail','Convidado',c_('Ativo')),('Utilizador 31','u31@exemplo.pt','Atleta',c_('Suspenso'))]
    d=desk(f'<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px">{h1("Utilizadores")}<div style="width:420px">{fld("Procurar","","search")}</div></div>{table(["Nome","E-mail","Papel","Estado"],rows)}',admin=6)
    return screenrow('Administração · Utilizadores',admmob('Utilizadores',[(r[0],r[2],r[3]) for r in rows]),d)
# ---------- board writer ----------
def v(P): return ''.join(f'--{k}:{x};' for k,x in P.items())
SYM_L='/_blob/b4badd18f00176ba90fb8871548e48e4'
def board(fname,title,kicker,rows,h):
    body=''.join(rows)
    html=('<!doctype html>\n<html lang="pt-PT">\n<head>\n<meta charset="utf-8">\n'+f'<title>{title}</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="stylesheet" href="{FONTS}">\n<style>\nbody{{margin:0}}\n.t tbody tr:last-child td,.t tbody tr:last-child th{{border-bottom:0}}\n</style>\n</helmet>\n'
      f'<div style="{{{{vars}}}}width:1936px;box-sizing:border-box;padding:56px 48px 64px;background:var(--bg);font-family:{FB};color:var(--t);display:flex;flex-direction:column;gap:48px"><header style="display:flex;flex-direction:column;gap:8px;padding-bottom:24px;border-bottom:2px solid var(--t)"><p style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:var(--p)">{kicker}</p><h1 style="margin:0;{H};font-size:56px;line-height:60px">{title.split(": ")[1][0].upper()+title.split(": ")[1][1:]}</h1><p style="margin:0;font-size:18px;color:var(--m)">Tema {{{{temaNome}}}} · dados de exemplo · mapa ilustrativo</p></header>{body}</div>\n</x-dc>\n'
      "<script type=\"text/x-dc\" data-dc-script data-props='"+json.dumps({"tema":{"editor":"enum","options":["claro","escuro"],"default":"claro"},"$preview":{"width":1936,"height":h}},ensure_ascii=False)+"'>\nclass Component extends DCLogic {\n  renderVals() {\n"
      f"    const dark = (this.props.tema ?? 'claro') === 'escuro';\n    return {{ vars: dark ? '{v(KT)}' : '{v(LT)}', temaNome: dark ? 'escuro' : 'claro', logo: dark ? '{LOGO_D}' : '{LOGO_L}', logoSym: '{SYM_L}' }};\n  }}\n}}\n</script>\n</body>\n</html>\n")
    R='root/project/B2/'
    open(R+fname+'.dc.html','w').write(html)
    open(R+fname+'Escuro.dc.html','w').write('<!doctype html>\n<html lang="pt-PT">\n<head>\n<meta charset="utf-8">\n'+f'<title>{title}, tema escuro</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="stylesheet" href="{FONTS}">\n<style>\nbody{{margin:0}}\n</style>\n</helmet>\n<dc-import name="{fname}" tema="escuro" hint-size="1936px,{h}px"></dc-import>\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":1936,"height":{h}}}}}\'>\nclass Component extends DCLogic {{\n  renderVals() {{ return {{}}; }}\n}}\n</script>\n</body>\n</html>\n')
    print(fname,len(html))
hr=lambda n: 230+n*1012
board('Jogo','Direção B: ecrãs de jogo','Fase 2 · Lote 3',[ronda(),resultado(),resumo()],hr(3))
board('Conta','Direção B: conta e competição','Fase 2 · Lote 4',[entrada(),conta(),perfil(),desafios(),rankings(),historico(),estat()],hr(7))
board('Admin','Direção B: painel de administração','Fase 2 · Lote 5',[a_mapas(),a_alin(),a_foto(),a_mod(),a_des(),a_clubes(),a_users()],hr(7))
