def L(h):
    h=h.lstrip('#');r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c:c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    x,y=sorted([L(a),L(b)],reverse=True);return (x+0.05)/(y+0.05)
P={
'A claro':dict(s='#FFFFFF',r='#F6F2F7',t='#1C1520',m='#5E5466',p='#8A1F7E',op='#FFFFFF',a='#00756B',b='#8E8596',ok='#1E7A3C',wa='#9A5800',er='#C0262D',inf='#1F5FB8'),
'A escuro':dict(s='#141016',r='#221B25',t='#F4EFF6',m='#B7ACBD',p='#E58AD6',op='#1C0A19',a='#4CC9B8',b='#6E6375',ok='#62CC82',wa='#F0AA45',er='#FF8080',inf='#86B6FF'),
'B claro':dict(s='#FFFFFF',r='#F3F2EF',t='#111111',m='#575550',p='#C2410C',op='#FFFFFF',a='#111111',b='#8A8780',ok='#1A7F37',wa='#8A5A00',er='#B91C1C',inf='#1D4ED8'),
'B escuro':dict(s='#0F0F0E',r='#1C1B19',t='#F5F4F0',m='#ABA89F',p='#FF7A3D',op='#111111',a='#F5F4F0',b='#6B6862',ok='#4ADE80',wa='#FBBF24',er='#F87171',inf='#7AA7FF'),
'C claro':dict(s='#F7F7FB',r='#FFFFFF',t='#15172E',m='#555973',p='#2D2F9E',op='#FFFFFF',a='#C2412A',b='#8D90A8',ok='#1D7A45',wa='#8F5B00',er='#B4232F',inf='#1F63B5'),
'C escuro':dict(s='#0E0F1F',r='#191B33',t='#ECEDF8',m='#A7AACA',p='#A3A6FF',op='#0E0F1F',a='#FF8A6B',b='#5E6187',ok='#5BD08A',wa='#F2B347',er='#FF8A8F',inf='#7FB4FF'),
}
for n,c in P.items():
    out=[f"t/s {cr(c['t'],c['s']):.1f}",f"t/r {cr(c['t'],c['r']):.1f}",f"m/s {cr(c['m'],c['s']):.1f}",f"m/r {cr(c['m'],c['r']):.1f}",f"op/p {cr(c['op'],c['p']):.1f}",f"p/s {cr(c['p'],c['s']):.1f}",f"a/s {cr(c['a'],c['s']):.1f}",f"b/s {cr(c['b'],c['s']):.1f}"]
    out+= [f"{k}/s {cr(c[k],c['s']):.1f}" for k in ('ok','wa','er','inf')]
    print(n,' | '.join(out))
