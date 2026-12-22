# OriGuesser: Roteiro de Desenvolvimento

**Versão:** 1.2 (22 de dezembro de 2026)

## Sumário

O desenvolvimento divide-se em oito fases técnicas (F0 a F8) e numa porta obrigatória de design (G-Design). Em cada fase indicam-se as tarefas, o que pode decorrer em paralelo, os pontos de integração, os riscos de conflito e os momentos em que é necessária a aprovação do utilizador. Os identificadores das tarefas correspondem aos de `TASK_BREAKDOWN.md`.

Como a versão 1.0 inclui todo o âmbito (P11), só é lançada no fim de F8. Cada fase termina com um **marco interno** e uma demonstração ao utilizador (S4, aprovada na P25); a fase seguinte só começa formalmente depois dessa demonstração.

## 1. Visão geral

```
F0 Fundações
 └─> F1 Dados, API base, autenticação
      └─> F2 Mapas e fotografias  (MAP e FOT em paralelo)
           └─> F3 Jogo (MVP técnico, interface sem design)
                ├─> G-Design (sessão com o utilizador; pode começar logo após M1)
                ├─> F4 Administração e moderação
                ├─> F5 Rankings, perfis, estatísticas   (F4 e F5 em paralelo)
                │    └─> F6 Clubes
                └─> F7 Aplicação do design (exige MD e F4 a F6 estáveis)
                     └─> F8 Segurança, desempenho, deploy -> versão 1.0
```

**Regra da porta G-Design:** nenhuma tarefa com o selo `[VISUAL]` pode começar antes do marco MD. A sessão de design pode decorrer em qualquer momento a partir de M1, em paralelo com o desenvolvimento técnico.

## 2. Fases

**Nota (P39):** por omissão, as tarefas executam-se uma de cada vez, numa única sessão. A coluna «Paralelismo» indica apenas que tarefas não dependem umas das outras e podem, por isso, ser feitas por qualquer ordem.

### F0. Fundações
**Objetivo:** repositório pronto para vários agentes trabalharem sem conflitos.

| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `ARQ-01` monorepo, TypeScript, lint, licença | Sozinha (cria a base) |
| 2 | `ARQ-02` pacote shared; `ARQ-03` Docker de desenvolvimento; `ARQ-05` convenções e ADR | Em paralelo |
| 3 | `ARQ-04` CI; `ARQ-07` esqueleto da web; `ARQ-08` esqueleto da API; `ARQ-06` estrutura do tema | Em paralelo (ficheiros distintos) |
| 4 | `TST-01` infraestrutura de testes | Depois de `ARQ-08` |

- **Integração:** `ARQ-04` integra lint, tipos e testes de todos os pacotes.
- **Risco de conflito:** `package.json` da raiz, `pnpm-workspace.yaml`, `tsconfig.base.json`. Só `ARQ-01` os cria; depois, as alterações a esses ficheiros são feitas sequencialmente pelo orquestrador.
- **Aprovação do utilizador:** nenhuma nova (licença MIT aprovada na P14). Demonstração do marco M0.
- **Marco M0:** `pnpm install && pnpm lint && pnpm typecheck && pnpm test` a verde em CI; `docker compose up` arranca PostgreSQL/PostGIS, MinIO e Mailpit.

### F1. Dados, API base e autenticação
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `BD-01` esquema do núcleo (utilizadores, sessões, organizações, membros) | Sozinha |
| 2 | `AUT-01` e-mail e palavra-passe; `AUT-05` autorização por papéis | Em paralelo (módulos distintos) |
| 3 | `AUT-02` confirmação e recuperação; `AUT-03` ligação mágica; `AUT-04` convidado | Em paralelo, todas dependem de `AUT-01` |
| 4 | `AUT-06` gestão de conta; `TST-03` matriz de autorização | Em paralelo |
| 5 | `UI-02` páginas de autenticação funcionais; `UI-03` navegação estrutural; `UI-04` infraestrutura de i18n | Em paralelo, sem design |

- **Integração:** cliente da API em `apps/web` com os contratos de `packages/shared`.
- **Risco de conflito:** `packages/shared/src/contracts/auth.ts` (só `AUT-01` cria; restantes acrescentam em sequência); `apps/api/src/app.ts` (registo de módulos: alterações sequenciais).
- **Aprovação do utilizador:** nenhuma nova (P12 e P13 já aprovadas).
- **Marco M1:** registo, login, ligação mágica e convidado funcionam de ponta a ponta; matriz de autorização a verde.

### F2. Mapas e fotografias
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `BD-02` esquema de mapas; `BD-03` esquema de fotografias | Em paralelo (tabelas distintas; migrações numeradas pelo orquestrador) |
| 2 | Linha MAP: `MAP-01` georreferenciação, `MAP-02` importação e alinhamento (API), `MAP-03` derivados do mapa | Linha MAP em paralelo com a linha FOT |
| 2 | Linha FOT: `FOT-01` upload, `FOT-02` EXIF, `FOT-03` derivados sem EXIF, `FOT-04` desfocagem (API) | Em paralelo com a linha MAP |
| 3 | `MAP-04` vista do mapa (MapLibre); `MAP-05` ferramenta de alinhamento; `FOT-05` editor de desfocagem; `FOT-06` posição manual | Em paralelo (componentes distintos) |
| 4 | `MAP-06` adaptadores KMZ/KML, world file e GeoTIFF | Depois de `MAP-02` |

- **Integração:** `FOT-02` valida que o ponto GPS está dentro do mapa, usando `MAP-01`. Este é o ponto de integração entre as duas linhas.
- **Risco de conflito:** `infra/db/migrations` (numeração atribuída pelo orquestrador); `apps/api/src/infra/storage` (só `FOT-01` cria).
- **Aprovação do utilizador:** nenhuma nova (formatos aprovados na P2 e P2a; a reprojeção no servidor mantém a MapLibre). Demonstração do marco M2.
- **Marco M2:** um administrador importa um mapa, alinha-o com 3 ou mais pontos de controlo, carrega uma fotografia com GPS, desfoca uma zona e vê a fotografia posicionada no mapa.

### F3. Jogo (MVP técnico)
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `BD-04` esquema de jogo; `JOG-01` estratégias de pontuação | Em paralelo |
| 2 | `JOG-02` API de desafios | Depois de `BD-04` e `JOG-01` |
| 3 | `JOG-03` motor de partida | Depois de `JOG-02` |
| 4 | `JOG-04` anti-batota; `JOG-05` jogo como convidado; `BD-05` dados de demonstração | Em paralelo |
| 5 | `UI-01` fluxo de jogo funcional; `TST-02` E2E base | `TST-02` depois de `UI-01` |

- **Integração:** `UI-01` liga `MAP-04` (vista do mapa), a fotografia derivada (`FOT-03`) e o motor (`JOG-03`).
- **Risco de conflito:** `packages/shared/src/scoring` (só `JOG-01`); `apps/web/src/features/game` (só `UI-01`).
- **Aprovação do utilizador:** nenhuma nova (P17 e P19 aprovadas). Demonstração do marco M3.
- **Marco M3:** partida completa (5 rondas, por exemplo), com pontuação calculada no servidor e resumo final, jogável com o tema neutro de desenvolvimento.

### G-Design. Porta de design (sessão com o utilizador)
**Tarefa:** `UI-10` recolha das decisões de design. **Não é programação.**

1. O orquestrador apresenta ao utilizador o inventário de ecrãs e componentes existentes (gerado a partir da interface funcional).
2. Faz perguntas uma de cada vez (DS-01 a DS-11, em `USER_DECISIONS.md`) e recolhe referências, imagens, templates ou temas externos.
3. Regista as respostas em `USER_DECISIONS.md` e num documento `docs/design/DESIGN_SPEC.md`, que o utilizador aprova.

- **Pode começar:** a partir de M1, quando o utilizador quiser.
- **Marco MD:** `DESIGN_SPEC.md` aprovado pelo utilizador. Desbloqueia todas as tarefas `[VISUAL]`.

### F4. Administração e moderação
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `ADM-06` registo de auditoria | Sozinha (outras tarefas registam eventos) |
| 2 | `ADM-01` mapas; `ADM-02` fotografias; `ADM-04` desafios; `ADM-05` utilizadores e papéis | Em paralelo (páginas e rotas distintas) |
| 3 | `FOT-07` submissão por jogadores; `ADM-03` fila de moderação | `ADM-03` depois de `FOT-07` |

- **Risco de conflito:** layout e navegação do painel (`apps/web/src/features/admin/AdminLayout.tsx`): criado por `ADM-01`, alterado pelos outros só em sequência.
- **Marco M4:** todo o conteúdo do jogo é gerido pelo painel, sem scripts; um jogador propõe uma fotografia e um moderador aprova-a.

### F5. Rankings, perfis, estatísticas e histórico (em paralelo com F4)
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `EST-01` histórico de partidas; `RNK-01` cálculo de rankings; `BD-06` índices e vistas | `RNK-01` e `BD-06` coordenadas (vistas de ranking) |
| 2 | `EST-02` estatísticas pessoais; `EST-03` estatísticas por desafio; `RNK-02` API de rankings; `RNK-03` perfis públicos | Em paralelo |
| 3 | `RNK-04` interface de rankings e perfis; `EST-04` interface de histórico e estatísticas | Em paralelo, funcionais sem design |

- **Aprovação do utilizador:** nenhuma nova (P18, P18a e P26 aprovadas). Demonstração do marco M5.
- **Marco M5:** rankings por desafio e global, perfis e histórico pessoal visíveis.

### F6. Clubes e multi-organização
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `ADM-07` pedidos de clube, aprovação e gestão de membros | Sozinha |
| 2 | `AUT-07` convites e adesão a clubes | Depois de `ADM-07` |
| 3 | Extensões: rankings por clube (`RNK-01` alargado), desafios de clube (`JOG-02` alargado), moderação por clube (`ADM-03` alargado) | Sequenciais, por módulo |

- **Aprovação do utilizador:** nenhuma nova (P24 aprovada). Demonstração do marco M6.
- **Marco M6:** dois clubes isolados, cada um com organizadores, fotografias, desafios e rankings próprios; testes de isolamento a verde.

### F7. Aplicação do design aprovado `[VISUAL]`
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `UI-11` valores dos tokens aprovados | Sozinha (base de todas as outras) |
| 2 | `UI-12` layouts e componentes aprovados | Divisível por área (jogo, conta, administração, rankings), com reservas de ficheiros |
| 3 | `UI-13` animações; `UI-14` temas claro e escuro (se aprovados); `UI-05` acessibilidade | Em paralelo |
| 4 | `TST-04` regressão visual | Depois de `UI-12` |

- **Aprovação do utilizador:** validação visual no fim de cada área (capturas de ecrã).
- **Marco M7:** interface final aprovada pelo utilizador.

### F8. Segurança, desempenho, deploy e documentação
| Ordem | Tarefas | Paralelismo |
|---|---|---|
| 1 | `SEG-01` cabeçalhos, CSP, CSRF, CORS; `SEG-02` limites e uploads seguros; `SEG-05` desempenho | Em paralelo |
| 2 | `SEG-03` auditoria de segurança; `SEG-04` RGPD (prazos da P16); `TST-05` carga leve | Em paralelo |
| 3 | `DEP-01` imagens de produção; `DEP-04` observabilidade | Em paralelo |
| 4 | `DEP-02` deploy (VPS na UE e e-mail transacional na UE); `DEP-03` backups e restauro | Sequenciais |
| 5 | `DEP-05` manuais de utilizador e administração; `DEP-06` documentação técnica | Em paralelo |

- **Aprovação do utilizador:** escolha do fornecedor concreto do VPS e do e-mail (dentro da P15 e da P22), autorização de cada deploy e autorização final de lançamento.
- **Marco M8:** versão 1.0 em produção, com backups testados e documentação completa.

## 3. Caminho crítico

`ARQ-01` > `ARQ-08` > `BD-01` > `AUT-01` > `AUT-05` > `BD-02` > `MAP-01` > `MAP-04` > `BD-04` > `JOG-01` > `JOG-02` > `JOG-03` > `UI-01` > (MD) > `UI-11` > `UI-12` > `SEG-03` > `DEP-02`

Atrasos no marco **MD** (decisões de design) e nas demonstrações de fim de fase atrasam diretamente este caminho ou as fases que dele dependem.

## 4. Momentos de aprovação do utilizador

| Momento | Decisões | Bloqueia |
|---|---|---|
| A partir de M1 | DS-01 a DS-11 (G-Design) | Todas as tarefas `[VISUAL]` |
| F7 | Validação visual por área | Conclusão de `UI-12` |
| F8 | Fornecedores concretos de VPS e de e-mail; autorização de cada deploy e do lançamento | `DEP-02` |
| Fim de cada fase | Demonstração do marco (S4, aprovada) | Início formal da fase seguinte |

As decisões P2, P14 a P22 e P24 a P26 já estão aprovadas (ver `USER_DECISIONS.md`).

## 5. Pontos de integração

| ID | Integração | Fase | Responsável pela verificação |
|---|---|---|---|
| I1 | Contratos de `packages/shared` usados pela web e pela API | F1 | Orquestrador (verificação de tipos em CI) |
| I2 | GPS da fotografia validado contra a área do mapa | F2 | Revisão pelo Opus 5.6 em sessão nova |
| I3 | Vista do mapa, fotografia e motor de jogo | F3 | Teste E2E `TST-02` |
| I4 | Moderação, desfocagem e publicação | F4 | Testes de integração e E2E |
| I5 | Partidas, rankings e estatísticas | F5 | Testes de integração com dados de `BD-05` |
| I6 | Isolamento entre clubes | F6 | Matriz de autorização `TST-03` alargada |
| I7 | Tokens de design em todos os componentes | F7 | Regressão visual `TST-04` |
