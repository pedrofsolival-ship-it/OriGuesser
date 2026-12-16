# OriGuesser: Quadro de Estado

**Atualizado em:** 16 de dezembro de 2026 · **Fase atual:** F0 (por iniciar) · **Último marco:** nenhum

## Sumário

Quadro de trabalho do orquestrador (Sonnet 5.5). Regista o estado de cada tarefa, as reservas de ficheiros, os bloqueios e a passagem de testemunho entre sessões. Os estados estão definidos em `ORCHESTRATOR_GUIDE.md`, ponto 3.

## 1. Marcos

| Marco | Descrição | Estado | Data |
|---|---|---|---|
| M0 | Fundações | por atingir | |
| M1 | Contas e papéis | por atingir | |
| M2 | Mapas e fotografias | por atingir | |
| M3 | Partida jogável (sem design) | por atingir | |
| MD | Design aprovado pelo utilizador | por atingir | |
| M4 | Administração e moderação | por atingir | |
| M5 | Rankings, perfis e estatísticas | por atingir | |
| M6 | Clubes | por atingir | |
| M7 | Interface final aprovada | por atingir | |
| M8 | Versão 1.0 em produção | por atingir | |

## 2. Reservas de ficheiros ativas

| Tarefa | Agente (modelo) | Ramo | Ficheiros e diretórios reservados | Desde |
|---|---|---|---|---|
| | | | | |

## 3. Decisões pendentes que bloqueiam trabalho

| Decisão | Bloqueia | Prazo (fase) |
|---|---|---|
| P14 licença | ARQ-01 (ficheiro LICENSE) | Início de F0 |
| P2 formato dos mapas | MAP-06 | F2 |
| P17 pontuação por omissão | JOG-02 (valores) | Fim de F3 |
| P19 línguas | UI-04 (línguas adicionais) | F3 |
| DS-01 a DS-11 (G-Design) | Todas as tarefas [VISUAL] | A partir de M1 |
| P18 rankings | RNK-01 | Início de F5 |
| P24 clubes | ADM-07, AUT-07 | Início de F6 |
| P16 retenção | SEG-04, AUT-06 (prazos) | F8 |
| P15 SMTP, P22 alojamento | DEP-02 | F8 |
| P20 telemóvel | DEP-01 (PWA) | G-Design |

## 4. Tarefas

| Tarefa | Título | Modelo | Estado | Ramo | Notas |
|---|---|---|---|---|---|
| ARQ-01 | Monorepo e configuração base | Sonnet (medium) | bloqueada | | Espera P14 |
| ARQ-02 | Pacote partilhado (contratos e utilitários) | Opus (high) | por iniciar | |  |
| ARQ-03 | Docker para desenvolvimento | Haiku (medium) | por iniciar | |  |
| ARQ-04 | Integração contínua | Haiku (medium) | por iniciar | |  |
| ARQ-05 | Convenções e registos de decisão | Sonnet (medium) | por iniciar | |  |
| ARQ-06 | Estrutura do tema (sem design) | Sonnet (medium) | por iniciar | |  |
| ARQ-07 | Esqueleto da aplicação web | Sonnet (medium) | por iniciar | |  |
| ARQ-08 | Esqueleto da API | Sonnet (high) | por iniciar | |  |
| BD-01 | Esquema do núcleo | Opus (high) | por iniciar | |  |
| BD-02 | Esquema de mapas | Opus (high) | por iniciar | |  |
| BD-03 | Esquema de fotografias e moderação | Opus (high) | por iniciar | |  |
| BD-04 | Esquema de jogo | Opus (high) | por iniciar | |  |
| BD-05 | Dados de demonstração e fábricas | Haiku (medium) | por iniciar | |  |
| BD-06 | Índices e vistas para rankings e estatísticas | Opus (high) | por iniciar | |  |
| AUT-01 | Registo e login com e-mail e palavra-passe | Opus (high) | por iniciar | |  |
| AUT-02 | Confirmação de e-mail e recuperação de palavra-passe | Sonnet (high) | por iniciar | |  |
| AUT-03 | Ligação mágica por e-mail | Opus (high) | por iniciar | |  |
| AUT-04 | Modo convidado | Sonnet (medium) | por iniciar | |  |
| AUT-05 | Autorização por papéis | Opus (high) | por iniciar | |  |
| AUT-06 | Gestão de conta e direitos RGPD | Sonnet (high) | bloqueada | | Espera P16 |
| AUT-07 | Convites e adesão a clubes | Sonnet (high) | bloqueada | | Espera P24 |
| MAP-01 | Módulo de georreferenciação | Opus (high) | por iniciar | |  |
| MAP-02 | Importação de mapas e alinhamento por pontos de controlo (API) | Sonnet (high) | por iniciar | |  |
| MAP-03 | Derivados da imagem do mapa | Sonnet (medium) | por iniciar | |  |
| MAP-04 | Componente de vista do mapa de orientação | Opus (high) | por iniciar | |  |
| MAP-05 | Ferramenta de alinhamento manual (interface funcional) | Sonnet (high) | por iniciar | |  |
| MAP-06 | Adaptadores de formatos de georreferenciação | Opus (high) | bloqueada | | Espera P2 |
| FOT-01 | Upload de fotografias e abstração de armazenamento | Sonnet (high) | por iniciar | |  |
| FOT-02 | Extração de metadados EXIF | Sonnet (high) | por iniciar | |  |
| FOT-03 | Derivados sem EXIF | Sonnet (medium) | por iniciar | |  |
| FOT-04 | Desfocagem de regiões (API) | Opus (high) | por iniciar | |  |
| FOT-05 | Editor de desfocagem (interface funcional) | Sonnet (high) | por iniciar | |  |
| FOT-06 | Posicionamento manual da fotografia | Sonnet (medium) | por iniciar | |  |
| FOT-07 | Submissão de fotografias por jogadores | Sonnet (high) | por iniciar | |  |
| JOG-01 | Estratégias de pontuação | Opus (high) | por iniciar | |  |
| JOG-02 | Gestão de desafios (API) | Sonnet (high) | bloqueada | | Espera P17 |
| JOG-03 | Motor de partida | Opus (high) | por iniciar | |  |
| JOG-04 | Proteções contra batota | Opus (high) | por iniciar | |  |
| JOG-05 | Jogo como convidado | Sonnet (medium) | por iniciar | |  |
| UI-01 | Fluxo de jogo funcional (sem design) | Sonnet (high) | por iniciar | |  |
| UI-02 | Páginas de autenticação (funcionais) | Sonnet (medium) | por iniciar | |  |
| UI-03 | Navegação e estrutura de páginas | Sonnet (medium) | por iniciar | |  |
| UI-04 | Infraestrutura de internacionalização | Haiku (medium) | bloqueada | | Espera P19 |
| UI-05 | Acessibilidade base | Sonnet (high) | por iniciar | |  |
| UI-10 | Recolha das decisões de design (porta G-Design) | Sonnet (high) | por iniciar | |  |
| UI-11 | Aplicação dos tokens aprovados | Sonnet (high) | bloqueada | | Espera MD |
| UI-12 | Layouts e componentes aprovados | Sonnet (high) | bloqueada | | Espera MD |
| UI-13 | Animações e transições aprovadas | Sonnet (medium) | bloqueada | | Espera MD |
| UI-14 | Temas claro e escuro | Sonnet (medium) | bloqueada | | Espera MD; Espera DS-04 |
| ADM-01 | Gestão de mapas | Sonnet (high) | por iniciar | |  |
| ADM-02 | Gestão de fotografias | Sonnet (high) | por iniciar | |  |
| ADM-03 | Fila de moderação | Sonnet (high) | por iniciar | |  |
| ADM-04 | Gestão de desafios e pontuação | Sonnet (high) | por iniciar | |  |
| ADM-05 | Gestão de utilizadores e papéis | Sonnet (high) | por iniciar | |  |
| ADM-06 | Registo de auditoria | Sonnet (medium) | por iniciar | |  |
| ADM-07 | Gestão de clubes e membros | Opus (high) | bloqueada | | Espera P24 |
| RNK-01 | Cálculo de rankings | Opus (high) | bloqueada | | Espera P18 |
| RNK-02 | API de rankings | Sonnet (medium) | por iniciar | |  |
| RNK-03 | Perfis públicos | Sonnet (medium) | por iniciar | |  |
| RNK-04 | Interface de rankings e perfis | Sonnet (medium) | por iniciar | |  |
| EST-01 | Histórico de partidas | Sonnet (medium) | por iniciar | |  |
| EST-02 | Estatísticas pessoais | Sonnet (high) | por iniciar | |  |
| EST-03 | Estatísticas por desafio | Sonnet (medium) | por iniciar | |  |
| EST-04 | Interface de histórico e estatísticas | Sonnet (medium) | por iniciar | |  |
| TST-01 | Infraestrutura de testes | Sonnet (high) | por iniciar | |  |
| TST-02 | Testes ponta a ponta | Sonnet (high) | por iniciar | |  |
| TST-03 | Matriz de autorização | Sonnet (high) | por iniciar | |  |
| TST-04 | Regressão visual | Sonnet (medium) | bloqueada | | Espera MD |
| TST-05 | Testes de carga leves | Haiku (medium) | por iniciar | |  |
| SEG-01 | Cabeçalhos, CSP, CORS e CSRF | Sonnet (high) | por iniciar | |  |
| SEG-02 | Limites de pedidos e uploads seguros | Opus (high) | por iniciar | |  |
| SEG-03 | Auditoria de segurança | Opus (high) | por iniciar | |  |
| SEG-04 | Proteção de dados (RGPD) | Sonnet (high) | bloqueada | | Espera P16 |
| SEG-05 | Otimização de desempenho | Opus (high) | por iniciar | |  |
| DEP-01 | Imagens Docker de produção | Sonnet (medium) | bloqueada | | Espera P20 |
| DEP-02 | Pipeline de deploy | Sonnet (high) | bloqueada | | Espera P15, P22 |
| DEP-03 | Backups e restauro | Sonnet (medium) | por iniciar | |  |
| DEP-04 | Observabilidade | Haiku (medium) | por iniciar | |  |
| DEP-05 | Manuais de utilizador e de administração | Haiku (high) | por iniciar | |  |
| DEP-06 | Documentação técnica | Haiku (medium) | por iniciar | |  |

Nota: as tarefas com bloqueio parcial (por exemplo ARQ-01, JOG-02, UI-04, AUT-06, DEP-01) podem avançar na parte não bloqueada; o orquestrador muda o estado para `pronta` quando as dependências técnicas estiverem cumpridas e indica a parte em espera nas notas.

## 5. Registo de integrações

| Data | Tarefa | Commit de integração | Testes completos | Observações |
|---|---|---|---|---|
| | | | | |

## 6. Passagem de testemunho

Atualizar no fim de cada sessão.

- **Onde parou:** planeamento concluído; desenvolvimento por iniciar.
- **Por validar:** nada.
- **Perguntas abertas ao utilizador:** P14 (MIT ou Apache-2.0), necessária para ARQ-01.
- **Próximas tarefas prontas:** ARQ-01 (depois da P14).
