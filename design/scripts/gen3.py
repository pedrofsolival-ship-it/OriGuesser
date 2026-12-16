import json,re
src=open('gen2.py').read()
s=src.replace("tomadas=[('D1','Direção B (Baliza) escolhida para a fase 2.','Resposta à P1','2026-12-16'),('D2','Sem alterações à direção B tal como apresentada na fase 1.','Resposta à P2','2026-12-16')]",
 "tomadas=[('D1','Direção B (Baliza) escolhida para a fase 2.','Resposta à P1','2026-12-16'),('D2','Sem alterações à direção B tal como apresentada na fase 1.','Resposta à P2','2026-12-16'),('D3','Aprovadas as propostas P-1 a P-6: tokens mapEdge, mapHalo, onDanger e focusRing; moldura clara em fundo escuro; dois laranjas; favicon reforçado; sombra shadow.hard só em destaques.','Resposta à P3','2026-12-16')]")
s=s.replace("b+=sec('Decisões tomadas',tab(tomadas))+sec('Propostas por aprovar',tab(prop))","b+=sec('Decisões tomadas',tab(tomadas))+sec('Propostas aprovadas (ver D3)',tab(prop))")
s=s.replace("'Proposta (lote 1)'","'Aprovada (D3)'")
s=s.replace("for n,f in [('Logotipo',logotipo),('Tokens',tokens),('Decisoes',decisoes)]:","for n,f in [('Decisoes',decisoes)]:")
open('gen2.py','w').write(s)
