# OriGuesser: Plano Mestre

**Versão:** 1.1 (16 de dezembro de 2026)
**Autor do planeamento:** Opus 5.5 (arquiteto)
**Orquestrador e executor:** Opus 5.6 (P39)
**Estado:** aprovado para a fase de planeamento detalhado

## Sumário

O OriGuesser é um jogo de localização, ao estilo do GeoGuessr, dedicado ao treino de orientação (desporto). Em cada ronda o jogador vê uma fotografia do terreno e marca, **num mapa de orientação**, o ponto onde julga que a fotografia foi tirada. A pontuação depende da distância (e, se o desafio o definir, do tempo). A primeira fase cobre a orientação urbana, segundo a norma ISSprOM 2019-2. A extensão à orientação em floresta, segundo a ISOM 2017-2, fica para mais tarde.

Este documento fixa a arquitetura, as decisões técnicas, as funcionalidades e as fases. Os restantes documentos de `docs/planning/` detalham as tarefas, os modelos, a orquestração e as decisões do utilizador.

Legenda dos estados de decisão, usada em todos os documentos:

| Marca | Significado |
|---|---|
| **[APROVADA]** | Decidida pelo utilizador; não pode ser alterada sem a sua autorização |
| **[PROVISÓRIA]** | Proposta do arquiteto; pode ser usada, mas o utilizador pode revê-la |
| **[PENDENTE]** | Aguarda decisão do utilizador; as tarefas dependentes ficam bloqueadas |
| **[SUGESTÃO]** | Ideia do arquiteto, sem efeito até ser aprovada |

## 1. Objetivo e âmbito

### 1.1 Objetivo
Treinar a leitura de mapa de orientação e a relação mapa-terreno através de um jogo de localização com fotografias reais georreferenciadas.

### 1.2 Âmbito da versão 1.0 [APROVADA: P11]
A versão 1.0 inclui todo o âmbito pedido:
- jogo com desafios, rondas e pontuação configurável;
- contas de utilizador e modo convidado;
- mapas de orientação georreferenciados;
- fotografias com metadados GPS, desfocagem de dados pessoais e moderação;
- painel de administração;
- clubes (organizações) com papéis próprios;
- rankings e perfis;
- estatísticas e histórico.

### 1.3 Fora de âmbito na versão 1.0
- Orientação em floresta (ISOM 2017-2). A arquitetura não a deve impedir. [PROVISÓRIA]
- Multijogador, síncrono ou em tempo real. [APROVADA: P21]
- Importação de ficheiros nativos do OCAD e do OpenOrienteering Mapper. [APROVADA: P2a]
- Jogo sem ligação à rede. [APROVADA: P20]
- Aplicações nativas para iOS e Android; a PWA instalável cobre o telemóvel. [APROVADA: P20]

## 2. Análise do repositório de referência (Openguess)

Repositório: https://github.com/v-kamelowy/Openguess. O clone de leitura foi feito em 16 de dezembro de 2026, sem executar código.

### 2.1 Factos verificados
| Aspeto | Constatação | Evidência |
|---|---|---|
| Licença | GNU GPL versão 3 | `LICENSE`, `package.json` |
| Tecnologia | React 18 (Create React App), TypeScript 4.7, Tailwind, Mantine, API Express | `package.json`, `api/package.json` |
| Fonte das imagens | Google Street View, não fotografias | `src/pages/Guess.tsx` |
| Mapa | Google Maps JavaScript API (exige chave) | `src/pages/Guess.tsx`, linhas 90 a 95 |
| Pontuação | 5000 pontos até 25 m; acima disso, `4999,55 × b^km`, com `b = 0,835` fixo na prática | `src/pages/Guess.tsx`, linhas 251 a 279 |
| Validação | Pontuação calculada no cliente e estado em localStorage (falsificável) | `src/contexts/GameContext.tsx` |
| Autenticação | Supabase v1, apenas OAuth com Discord | `src/contexts/AuthContext.tsx` |
| EXIF/GPS | Não existe | Pesquisa em todo o código |
| Administração, rankings globais, testes, CI, Docker | Não existem | Estrutura do repositório |
| Atividade | 9 commits, todos em 2 de outubro de 2022 | `git log` |

### 2.2 Classificação
| Categoria | Elementos |
|---|---|
| Reutilizável como código | **Nenhum.** A licença GPL-3.0 é incompatível com a licença permissiva aprovada (P3), e a qualidade do código é baixa |
| Reutilizável como ideia | Fluxo escolha, ronda, resultado e resumo; minimapa com marcador e linha até ao local correto; modal de definições da partida; forma exponencial da pontuação |
| A adaptar | Fórmula de pontuação: escala em metros (orientação urbana, mapas de 1:4000 e 1:5000) em vez de quilómetros; cálculo no servidor |
| A desenvolver de raiz | Mapas de orientação georreferenciados, fotografias com EXIF, desfocagem, moderação, contas, papéis, clubes, rankings, estatísticas, administração, testes, CI e deploy |

**Regra para todos os agentes:** é proibido copiar, traduzir ou parafrasear linha a linha código do Openguess.

## 3. Decisões técnicas

Registo completo em `USER_DECISIONS.md`. Resumo:

| Área | Decisão | Estado |
|---|---|---|
| Mapa de resposta | Mapa de orientação (ISSprOM) | [APROVADA: P1] |
| Formato dos mapas | Imagem + KMZ/KML, imagem + world file, GeoTIFF, imagem com alinhamento manual; sem ficheiros nativos | [APROVADA: P2, P2a] |
| Licença | MIT | [APROVADA: P3, P14] |
| Origem das fotografias | Administradores, utilizadores com moderação, organizadores de clube | [APROVADA: P4] |
| Servidor | API própria Node.js/TypeScript (Fastify), PostgreSQL/PostGIS, armazenamento S3, Docker | [APROVADA: P5] |
| Pontuação | Configurável por desafio | [APROVADA: P6] |
| Modelos de IA | Opus 5.6 no desenvolvimento e na revisão; Haiku 5.5 nas tarefas pequenas; sem Fable | [APROVADA: P7, P38 e P39] |
| Esforço dos modelos | No máximo `high` | [APROVADA: P8] |
| Frontend, mapa, ORM, repositório | React + Vite, MapLibre GL JS, Drizzle, monorepo pnpm | [APROVADA: P10] |
| Autenticação | E-mail e palavra-passe, ligação mágica, modo convidado | [APROVADA: P12] |
| Dados pessoais nas fotografias | Desfocagem manual aplicada no servidor | [APROVADA: P13] |
| Pontuação por omissão | 5000 pontos, máximo até 5 m, metade a 50 m, sem bónus de tempo | [APROVADA: P17] |
| Rankings | Melhor tentativa; época anual e histórico acumulado; soma das melhores nos rankings agregados | [APROVADA: P18, P18a, P26] |
| Clubes | Criados a pedido, com aprovação de `platform_admin` | [APROVADA: P24] |
| Línguas | Português europeu e inglês | [APROVADA: P19] |
| Telemóvel | PWA instalável, com rede | [APROVADA: P20] |
| Multijogador | Não na versão 1.0 | [APROVADA: P21] |
| Alojamento e e-mail | VPS na UE com Docker Compose; e-mail transacional na UE | [APROVADA: P22, P15] |
| Retenção de dados | Prazos da P16 (configuráveis) | [APROVADA: P16] |
| Design e identidade visual | Exclusivamente do utilizador | [APROVADA]; conteúdo [PENDENTE] |

## 4. Arquitetura

### 4.1 Visão geral

```
                 Navegador (apps/web: React + Vite + MapLibre)
                                   |
                          HTTPS (JSON, cookies)
                                   |
                     apps/api (Fastify, Node.js, TS)
            |                      |                       |
   PostgreSQL 16 + PostGIS   Armazenamento S3       SMTP (e-mails de conta)
     (Drizzle ORM)          (MinIO em desenvolvimento)
```

`packages/shared` é importado pelo frontend e pela API. Define os contratos (esquemas zod), os tipos, a georreferenciação e as estratégias de pontuação. Assim, a regra de cálculo é a mesma nos dois lados, mas o resultado oficial vem sempre do servidor.

### 4.2 Estrutura do repositório [APROVADA: P10 monorepo; detalhe PROVISÓRIO]

```
/
├── apps/
│   ├── web/               # SPA React (Vite), sem design definitivo até G-Design
│   └── api/               # API Fastify
├── packages/
│   ├── shared/            # zod, tipos, contratos, georef, scoring
│   └── theme/             # estrutura de design tokens (sem valores visuais definitivos)
├── infra/
│   ├── docker/            # Dockerfiles e docker-compose (dev e prod)
│   └── db/                # migrações Drizzle e seeds
├── docs/
│   ├── planning/          # estes documentos
│   ├── adr/               # registos de decisões de arquitetura
│   └── api/               # OpenAPI gerado
└── .github/workflows/     # CI
```

### 4.3 Módulos e interfaces

| Módulo | Localização | Responsabilidade | Interface principal (inglês) |
|---|---|---|---|
| Contratos | `packages/shared/src/contracts` | Esquemas zod de pedidos e respostas | `*Schema`, tipos `z.infer` |
| Georreferenciação | `packages/shared/src/georef` | Converter píxeis do mapa em coordenadas WGS84 e vice-versa | `GeoTransform { toLatLng(p: PixelPoint): LatLng; toPixel(c: LatLng): PixelPoint; residualErrorMeters: number }`, `fitAffine(controlPoints)` |
| Pontuação | `packages/shared/src/scoring` | Calcular os pontos de uma ronda | `ScoringStrategy { id; version; compute(input: RoundResultInput, config): RoundScore }` |
| Distância | `packages/shared/src/geo` | Distância geodésica | `haversineMeters(a, b)` |
| Importação de mapas | `apps/api/src/modules/maps/importers` | Adaptadores `manual`, `kmz`, `worldfile`, `geotiff` (P2) | `MapImporter { canHandle(file); import(file): ImportedMap }` |
| Fotografias | `apps/api/src/modules/photos` | Upload, EXIF, derivados, desfocagem | `PhotoService` |
| Moderação | `apps/api/src/modules/moderation` | Fila e decisões | `ModerationService` |
| Jogo | `apps/api/src/modules/game` | Partidas, rondas, palpites, cronómetro | `GameService` |
| Autenticação | `apps/api/src/modules/auth` | Sessões, palavra-passe, ligação mágica, convidados | `AuthService`, `requireAuth`, `requireRole` |
| Organizações | `apps/api/src/modules/orgs` | Clubes, membros, papéis | `OrgService` |
| Rankings e estatísticas | `apps/api/src/modules/stats` | Agregações, rankings, histórico | `StatsService` |
| Armazenamento | `apps/api/src/infra/storage` | Abstração S3 | `ObjectStorage { put; get; signedUrl; delete }` |
| Correio | `apps/api/src/infra/mail` | Abstração SMTP | `Mailer { send(template, to, data) }` |
| Vista do mapa | `apps/web/src/features/map` | Mostrar o mapa de orientação e captar cliques | `<OrienteeringMapView map={...} onGuess={...} />` |
| Tema | `packages/theme` | Tokens e variáveis CSS | `tokens.ts` gera `--og-*` |

### 4.4 Georreferenciação [PROVISÓRIA]
- Cada mapa de orientação é guardado como imagem raster, acompanhada de um conjunto de pontos de controlo (píxel e coordenada WGS84).
- A transformação afim (6 parâmetros), ajustada por mínimos quadrados, aceita 3 ou mais pontos e devolve o erro residual em metros. Serve também para mapas rodados.
- Para o MapLibre, calculam-se os 4 cantos da imagem com `toLatLng` e usa-se uma fonte `image` posicionada por esses cantos.
- Formatos de entrada [APROVADA: P2, P2a], todos convertidos em pontos de controlo WGS84:
  - `manual`: imagem sem georreferenciação, alinhada no painel;
  - `kmz`: KMZ/KML com `GroundOverlay` (cantos ou caixa e rotação em WGS84);
  - `worldfile`: imagem com `.pgw`/`.jgw`/`.tfw`, com o código EPSG indicado pelo utilizador (por omissão EPSG:3763, PT-TM06/ETRS89);
  - `geotiff`: georreferenciação interna lida no servidor.
- A reprojeção faz-se no servidor com `proj4`; o cliente recebe sempre WGS84. Por isso a MapLibre mantém-se (P10).
- Ficheiros nativos (.ocd, .omap, .xmap) não são importados; o guia do organizador explica como exportar.

### 4.5 Fotografias [APROVADA: P4, P13; detalhe PROVISÓRIO]
1. Upload multipart para a API, com limite de tamanho e verificação do tipo real (*magic bytes*).
2. Extração com `exifr` de GPS, direção (`GPSImgDirection`) e data. Se não houver GPS, a posição é marcada manualmente no mapa pelo autor ou pelo moderador.
3. Validação: o ponto tem de ficar dentro da área do mapa associado.
4. O original é guardado num *bucket* privado.
5. Regiões de desfocagem (retângulos ou polígonos) são desenhadas no carregamento ou na moderação. O `sharp` aplica-as e gera derivados (vários tamanhos, WebP/AVIF) **sem EXIF**.
6. Estados: `pending`, `approved`, `rejected`. Só as fotografias `approved` entram em desafios.
7. As fotografias de `organizer` e `platform_admin` são aprovadas automaticamente, mas a desfocagem continua obrigatória antes da publicação [APROVADA: P25, S3]. As de `player` passam sempre pela moderação.

### 4.6 Jogo e pontuação [APROVADA: P6; detalhe PROVISÓRIO]
- Um **desafio** tem: mapa, conjunto de fotografias, número de rondas, limite de tempo opcional, visibilidade (pública, clube, privada) e uma **configuração de pontuação versionada** (`scoring_config_id`, imutável depois de usada).
- Estratégias iniciais:
  - `distance_exponential`: `pontos = maxPoints` se `d <= toleranceMeters`; caso contrário `pontos = round(maxPoints × 2^(-(d - toleranceMeters) / (halfPointsDistanceMeters - toleranceMeters)))`, com `d` em metros.
  - Valores por omissão [APROVADA: P17]: `maxPoints = 5000`, `toleranceMeters = 5`, `halfPointsDistanceMeters = 50`, `timeWeight = 0`. Resultado: 5000 pontos até 5 m, 2500 a 50 m, cerca de 53 a 300 m.
  - `distance_time`: a anterior multiplicada por um fator de tempo configurável.
- O servidor cria a partida, sorteia as fotografias, regista o início de cada ronda e **não envia a localização real antes do palpite**. O cliente envia apenas o clique já convertido em latitude e longitude (e a API valida-o).
- Os rankings só comparam partidas com a mesma versão da configuração de pontuação.

### 4.12 Rankings [APROVADA: P18, P18a, P26]
- Em cada desafio conta a **melhor tentativa** de cada jogador.
- Há sempre dois períodos: a **época anual** (de 1 de janeiro a 31 de dezembro, fuso Europe/Lisbon) e o **histórico acumulado**.
- Âmbitos: por desafio, por clube e global.
- Ranking de clube e global: **soma das melhores pontuações** de cada jogador em cada desafio do período (P26).
- Os convidados nunca entram nos rankings.

### 4.13 Plataforma, línguas e alojamento [APROVADA: P15, P19, P20, P22]
- PWA instalável: manifesto e *service worker* apenas para os recursos estáticos; jogar exige rede (a validação anti-batota fica no servidor).
- Interface em português europeu e inglês; o português é a língua de referência e o CI verifica que as duas têm as mesmas chaves.
- Produção num VPS na União Europeia com Docker Compose; e-mail por um serviço transacional com servidores na UE (o fornecedor escolhe-se em F8).

### 4.7 Utilizadores, papéis e clubes [APROVADA: P4, P12; detalhe PROVISÓRIO]
| Papel | Âmbito | Permissões principais |
|---|---|---|
| `guest` | Sessão efémera | Jogar desafios públicos; sem histórico nem rankings |
| `player` | Plataforma | Jogar, histórico, rankings, propor fotografias (moderadas) |
| `moderator` | Organização ou plataforma | Moderar fotografias e desfocagem |
| `organizer` | Organização | Gerir mapas, fotografias e desafios do clube |
| `org_admin` | Organização | Gerir membros e papéis do clube |
| `platform_admin` | Plataforma | Tudo, incluindo clubes e utilizadores |

A autorização é verificada no servidor através de políticas centralizadas (`can(user, action, resource)`) e testada com uma matriz papel por ação.

### 4.8 Autenticação [APROVADA: P12; detalhe PROVISÓRIO]
- E-mail e palavra-passe: hash argon2id, confirmação de e-mail, recuperação por e-mail.
- Ligação mágica: token aleatório de uso único, guardado apenas como hash, válido 15 minutos.
- Convidado: sessão efémera, sem dados pessoais, apagada automaticamente.
- Sessões em cookie `HttpOnly`, `Secure`, `SameSite=Lax`, guardadas em PostgreSQL, com proteção CSRF nos pedidos que alteram estado e limite de pedidos nas rotas de autenticação.

### 4.9 Tema e design [APROVADA: o design pertence ao utilizador]
- Nenhum agente escolhe cores, tipografia, layouts, animações ou marca.
- O frontend usa componentes *headless* e variáveis CSS (`--og-*`) definidas em `packages/theme`. Até à porta **G-Design** existe apenas um tema neutro de desenvolvimento, marcado como provisório (escala de cinzentos e tipografia do sistema), que só serve para tornar a interface utilizável.
- A troca de tema faz-se substituindo os valores dos tokens, sem alterar componentes. Isto permite temas claro e escuro e importar temas de plataformas externas, se o utilizador o decidir.

### 4.10 Qualidade
| Tema | Ferramenta ou regra |
|---|---|
| Linguagem | TypeScript em modo `strict` em todos os pacotes |
| Estilo de código | ESLint e Prettier, aplicados em CI |
| Testes unitários | Vitest |
| Testes da API | `fastify.inject` com Testcontainers (PostgreSQL/PostGIS real) |
| Testes E2E | Playwright |
| CI | GitHub Actions: lint, tipos, testes, build |
| Commits | Conventional Commits, em inglês |
| Revisão | Cada tarefa é revista pelo Opus 5.6 numa sessão nova, sem o contexto do autor (P39) |
| Documentação | Estes documentos e os ADR são atualizados sempre que uma decisão muda |

### 4.11 Convenções de programação
- Identificadores em inglês: `camelCase` para variáveis e funções, `PascalCase` para tipos e componentes, `snake_case` para tabelas e colunas SQL, `kebab-case` para ficheiros.
- Texto da interface em português europeu e inglês, através do sistema de i18n (nunca diretamente no código).
- Validação de todas as entradas com zod, na fronteira da API.
- Erros da API num formato único: `{ error: { code, message, details? } }`.
- Sem lógica de negócio nos componentes React: hooks e serviços.
- Proibido acrescentar dependências sem as registar no PR e justificar.

## 5. Funcionalidades por área

| Área | Funcionalidades da versão 1.0 |
|---|---|
| Arquitetura | Monorepo, Docker de desenvolvimento, CI, convenções |
| Base de dados | Esquemas de utilizadores, organizações, mapas, fotografias, desafios, partidas, rankings |
| Autenticação | Registo, login, ligação mágica, convidado, recuperação, gestão de conta, apagamento (RGPD) |
| Mapas | Importação, alinhamento por pontos de controlo, vista interativa, conversão do clique |
| Fotografias | Upload, EXIF, posição manual, desfocagem, derivados sem EXIF, moderação |
| Jogo | Desafios, partidas, rondas cronometradas, pontuação configurável, resultado e resumo |
| Interface | Fluxos funcionais e, depois de G-Design, o design aprovado |
| Administração | Mapas, fotografias, moderação, desafios, utilizadores, clubes, auditoria |
| Rankings e perfis | Por desafio, por clube e global; perfis públicos |
| Estatísticas e histórico | Histórico pessoal, evolução, estatísticas por desafio |
| Testes | Unitários, integração, E2E, matriz de autorização |
| Segurança e otimização | Cabeçalhos, CSRF, limites, uploads seguros, desempenho de imagens e consultas |
| Deploy e documentação | Imagens Docker de produção, deploy, backups, observabilidade, manuais |

## 6. Fases

O detalhe está em `DEVELOPMENT_ROADMAP.md`.

| Fase | Nome | Marco |
|---|---|---|
| F0 | Fundações | M0: repositório pronto, CI a verde |
| F1 | Dados, API base e autenticação | M1: contas e papéis funcionais |
| F2 | Mapas e fotografias | M2: mapa georreferenciado e fotografia carregada com GPS |
| F3 | Jogo | M3: partida completa jogável (interface sem design) |
| G-Design | Porta de design | MD: design aprovado pelo utilizador |
| F4 | Administração e moderação | M4: painel completo |
| F5 | Rankings, perfis, estatísticas | M5: componente competitivo |
| F6 | Clubes | M6: multi-organização |
| F7 | Aplicação do design | M7: interface final aprovada |
| F8 | Segurança, desempenho, deploy | M8: versão 1.0 em produção |

## 7. Riscos técnicos

| ID | Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | Exportações de mapas com variantes inesperadas (P2) | Média | Médio | Alinhamento manual sempre disponível; adaptadores isolados e testados com ficheiros reais dos clubes |
| R2 | Precisão do GPS dos telemóveis (5 a 15 m em meio urbano) inferior à escala do jogo | Alta | Alto | Correção manual da posição na moderação; tolerância configurável na pontuação |
| R3 | Reprojeção de mapas em PT-TM06 | Média | Médio | `proj4` no servidor; testes com pontos de referência conhecidos |
| R4 | Fotografias com dados pessoais publicadas por engano | Média | Alto | Moderação obrigatória para `player`; desfocagem aplicada antes da publicação; originais privados |
| R5 | Batota (localização exposta, tempos falsificados) | Média | Médio | Localização só após o palpite; tempos no servidor |
| R6 | Conflitos entre agentes no mesmo ficheiro | Média | Médio | Reservas em `STATUS.md`, worktrees, integração sequencial |
| R7 | Âmbito da versão 1.0 extenso (P11) | Alta | Médio | Marcos internos com demonstração; prioridades MoSCoW |
| R8 | Imagens de mapa grandes (desempenho em telemóvel) | Média | Médio | Derivados em vários tamanhos; avaliar mosaicos (tiles) em F8 |
| R9 | Entrega de e-mails (ligação mágica) | Média | Médio | Serviço transacional na UE (P15), com SPF, DKIM e DMARC; Mailpit em desenvolvimento |

## 8. Documentos relacionados

- `TASK_BREAKDOWN.md`: tarefas e critérios de aceitação
- `MODEL_ASSIGNMENTS.md`: modelos por tarefa e justificação
- `ORCHESTRATOR_GUIDE.md`: manual da sessão principal (Opus 5.6)
- `AGENT_PROMPTS.md`: prompts por tarefa
- `DEVELOPMENT_ROADMAP.md`: sequência, paralelismo e marcos
- `USER_DECISIONS.md`: decisões do utilizador
- `STATUS.md`: estado corrente e reservas de ficheiros
