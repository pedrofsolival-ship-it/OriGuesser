# OriGuesser: Atribuição de Modelos

**Versão:** 2.0 (22 de dezembro de 2026)

## Sumário

Este documento indica que modelo de IA executa cada tarefa, com que esforço e porquê. Por decisão do utilizador (P39), o **Opus 5.6** executa e revê o desenvolvimento numa única sessão de trabalho, sem multiagentes por omissão, e o **Haiku 5.5** executa as tarefas pequenas. O Sonnet deixa de ser usado e o Fable continua excluído (P7). O esforço de raciocínio nunca passa de `high` (P8). O ultracode só se usa nos momentos do ponto 4.

## 1. Perfil dos modelos

Fonte dos dados: referência da API Claude incluída nas ferramentas do Claude Code (tabela em cache de 10 de dezembro de 2026). Os preços podem mudar e devem ser reconfirmados antes de estimativas de custo.

| Modelo | Contexto | Preço por milhão de tokens (entrada/saída, USD) | Esforço por omissão | Utilização no projeto |
|---|---|---|---|---|
| Opus 5.6 | 1 000 000 tokens | 4 / 20 | `medium` | Planeamento, implementação, revisão e *debugging* |
| Haiku 5.5 | 1 000 000 tokens | 0,10 / 0,50 (até 100 000 tokens de entrada) | `medium` | Tarefas pequenas, bem especificadas e de baixo risco |

## 2. Critérios de escolha

| Escolha | Quando |
|---|---|
| Opus 5.6 em `high` | Uma falha compromete a segurança, os dados pessoais ou a integridade do jogo; há matemática ou algoritmia não trivial; ou definem-se estruturas de que muitas tarefas dependem |
| Opus 5.6 em `medium` | Restante implementação: rotas, páginas, componentes, testes e documentação extensa |
| Haiku 5.5 em `medium` | Tarefas de complexidade S (até meio dia), com especificação fechada, que não tocam em contas, permissões, jogo, dados pessoais nem cópias de segurança |

O Haiku pode também executar subtarefas pequenas que cumpram o mesmo critério (por exemplo, a verificação de ligações internas, ARQ-05a, correções de texto ou atualizações do `STATUS.md`). O Haiku nunca revê código.

## 3. Modo de trabalho

1. **Uma tarefa de cada vez.** O Opus 5.6 implementa diretamente na sessão principal; não há equipa de agentes nem execução paralela por omissão.
2. **Tarefas do Haiku.** Executam-se numa sessão própria com esse modelo ou num único subagente, um de cada vez. O Opus verifica sempre o resultado.
3. **Revisão.** É feita pelo Opus 5.6 numa **sessão nova**, que recebe apenas o diff e os critérios de aceitação, sem o raciocínio nem as conclusões de quem escreveu o código.
4. **Esforço.** Definir o esforço da tarefa antes de começar (`/effort medium` ou `/effort high`). Proibido usar `xhigh` ou `max`.

## 4. Utilização do ultracode

O ultracode não é um nível de esforço: é um modo do Claude Code que lança fluxos com vários agentes (https://code.claude.com/docs/en/workflows, consultado em 2026-12-22). Mantém-se desligado (`/effort ultracode off`) e ativa-se só nos momentos seguintes, incluindo a palavra `ultracode` no pedido.

| Momento | Objetivo |
|---|---|
| Fim da autenticação (AUT-05 e TST-03) | Procurar falhas de permissões |
| Motor de jogo (JOG-03 e JOG-04) | Tentar fazer batota de várias formas |
| Clubes (ADM-07) | Confirmar o isolamento dos dados entre clubes |
| Aplicação do design (UI-12) | Dividir por áreas a maior tarefa do plano |
| Auditoria de segurança (SEG-03) | Auditoria completa |

- Nunca iniciar a sessão com `claude --effort ultracode`: essa opção fixa o esforço em `xhigh` (https://code.claude.com/docs/en/model-config, consultado em 2026-12-22), nível proibido pela P8.
- Antes de cada utilização, avisar o utilizador do consumo de tokens previsto.
- Utilizar o ultracode noutro momento exige aprovação do utilizador.

## 5. Atribuição por tarefa

«Opus (sessão nova)» designa a revisão descrita no ponto 3. As tarefas da F0 já concluídas (ARQ-01 a ARQ-08, UI-10 e TST-01) conservam o registo dos modelos que as executaram e reviram.

### 5.1 Arquitetura e configuração inicial
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| ARQ-01 | Sonnet (medium) | Opus | Configuração padrão bem conhecida; a revisão do Opus garante a coerência com a arquitetura |
| ARQ-02 | Opus (high) | Sonnet | Os contratos partilhados condicionam todas as tarefas seguintes |
| ARQ-03 | Haiku (medium) | Sonnet | Ficheiro Docker Compose padrão, especificação fechada |
| ARQ-04 | Haiku (medium) | Sonnet | Fluxo de CI padrão |
| ARQ-05 | Sonnet (medium) | Opus | Redação de convenções que tem de refletir fielmente o plano |
| ARQ-06 | Sonnet (medium) | Opus | Estrutura técnica simples; o Opus confirma que não há decisões visuais |
| ARQ-07 | Sonnet (medium) | Opus | Esqueleto React padrão |
| ARQ-08 | Sonnet (high) | Opus | Esqueleto Fastify com tratamento de erros e configuração, que todos os módulos usam |

### 5.2 Base de dados e backend
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| BD-01 | Opus (high) | Opus (sessão nova) | Contas, sessões e tokens: integridade e RGPD |
| BD-02 | Opus (high) | Opus (sessão nova) | Geometrias PostGIS e índices espaciais |
| BD-03 | Opus (high) | Opus (sessão nova) | Estados de moderação e privacidade |
| BD-04 | Opus (high) | Opus (sessão nova) | Pontuação auditável e versionada |
| BD-05 | Haiku (medium) | Opus | Dados de demonstração repetitivos |
| BD-06 | Opus (high) | Opus (sessão nova) | Desempenho de consultas e vistas materializadas |

### 5.3 Autenticação e gestão de utilizadores
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| AUT-01 | Opus (high) | Opus (sessão nova) | Segurança das sessões e das palavras-passe |
| AUT-02 | Opus (high) | Opus (sessão nova) | Fluxos padrão, mas com tokens sensíveis: uma falha permite tomar conta de uma conta |
| AUT-03 | Opus (high) | Opus (sessão nova) | Token de autenticação sem palavra-passe: risco elevado |
| AUT-04 | Opus (medium) | Opus (sessão nova) | Simples, mas tem de respeitar o isolamento |
| AUT-05 | Opus (high) | Opus (sessão nova) | Base de todo o controlo de acesso |
| AUT-06 | Opus (high) | Opus (sessão nova) | Direitos RGPD: a revisão verifica a completude do apagamento |
| AUT-07 | Opus (high) | Opus (sessão nova) | Escalada de privilégios possível através de convites |

### 5.4 Mapas interativos e geolocalização
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| MAP-01 | Opus (high) | Opus (sessão nova) | Matemática de georreferenciação (mínimos quadrados, propagação de erro) |
| MAP-02 | Opus (medium) | Opus (sessão nova) | CRUD com regras de validação definidas |
| MAP-03 | Opus (medium) | Opus (sessão nova) | Processamento de imagem padrão com `sharp` |
| MAP-04 | Opus (high) | Opus (sessão nova) | MapLibre com fonte de imagem e conversões exatas |
| MAP-05 | Opus (medium) | Opus (sessão nova) | Interface interativa com base em componentes já existentes |
| MAP-06 | Opus (high) | Opus (sessão nova) | Formatos geográficos e reprojeção |

### 5.5 Fotografias e metadados GPS
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| FOT-01 | Opus (high) | Opus (sessão nova) | Uploads: superfície de ataque |
| FOT-02 | Opus (medium) | Opus (sessão nova) | Biblioteca `exifr` bem documentada; casos de hemisfério a testar |
| FOT-03 | Opus (high) | Opus (sessão nova) | Remoção de metadados: uma fuga expõe a localização e dados pessoais |
| FOT-04 | Opus (high) | Opus (sessão nova) | A irreversibilidade da desfocagem é um requisito de privacidade |
| FOT-05 | Opus (medium) | Opus (sessão nova) | Componente interativo de interface |
| FOT-06 | Opus (medium) | Opus (sessão nova) | Reutiliza MAP-04 |
| FOT-07 | Opus (medium) | Opus (sessão nova) | Fluxo com moderação obrigatória |

### 5.6 Sistema de jogo e pontuação
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| JOG-01 | Opus (high) | Opus (sessão nova) | Funções matemáticas com propriedades a garantir |
| JOG-02 | Opus (medium) | Opus (sessão nova) | CRUD com versionamento |
| JOG-03 | Opus (high) | Opus (sessão nova) | Concorrência, tempos do servidor, integridade |
| JOG-04 | Opus (high) | Opus (sessão nova) | Raciocínio adversarial (anti-batota) |
| JOG-05 | Opus (medium) | Opus (sessão nova) | Variação simples do motor |

### 5.7 Interface e experiência de utilização
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| UI-01 | Opus (medium) | Opus (sessão nova) | Fluxo principal; integra mapa, fotografia e motor |
| UI-02 | Opus (medium) | Opus (sessão nova) | Formulários padrão |
| UI-03 | Opus (medium) | Opus (sessão nova) | Rotas e proteção por papel |
| UI-04 | Haiku (medium) | Opus | Configuração de i18n e ficheiros de texto |
| UI-05 | Opus (medium) | Opus (sessão nova) | Acessibilidade exige atenção ao detalhe |
| UI-10 | Sonnet (high) | Utilizador | Conduzida pelo orquestrador; só o utilizador aprova |
| UI-11 | Opus (medium) | Opus (sessão nova) e utilizador | Aplicação fiel da especificação aprovada |
| UI-12 | Opus (medium) | Opus (sessão nova) e utilizador | Grande volume de interface; validação visual pelo utilizador |
| UI-13 | Opus (medium) | Opus (sessão nova) e utilizador | Animações especificadas |
| UI-14 | Haiku (medium) | Opus e utilizador | Alternância de tema já especificada |

### 5.8 Painel de administração
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| ADM-01 | Opus (medium) | Opus (sessão nova) | Painel com integração da ferramenta de alinhamento |
| ADM-02 | Opus (medium) | Opus (sessão nova) | Carregamento em lote com erros parciais |
| ADM-03 | Opus (medium) | Opus (sessão nova) | Moderação e isolamento por clube |
| ADM-04 | Opus (medium) | Opus (sessão nova) | Configuração da pontuação |
| ADM-05 | Opus (high) | Opus (sessão nova) | Gestão de papéis: risco de escalada |
| ADM-06 | Opus (medium) | Opus (sessão nova) | Serviço simples de registo |
| ADM-07 | Opus (high) | Opus (sessão nova) | Isolamento multi-organização: falhas expõem dados de outros clubes |

### 5.9 Rankings e perfis
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| RNK-01 | Opus (high) | Opus (sessão nova) | Regras de ranking, desempates e versões de pontuação |
| RNK-02 | Opus (medium) | Opus (sessão nova) | Rotas paginadas |
| RNK-03 | Opus (medium) | Opus (sessão nova) | Perfis com privacidade |
| RNK-04 | Opus (medium) | Opus (sessão nova) | Páginas funcionais |

### 5.10 Estatísticas e histórico
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| EST-01 | Opus (medium) | Opus (sessão nova) | Consulta simples |
| EST-02 | Opus (medium) | Opus (sessão nova) | Cálculos estatísticos a validar |
| EST-03 | Opus (medium) | Opus (sessão nova) | Agregações |
| EST-04 | Opus (medium) | Opus (sessão nova) | Páginas e gráficos funcionais |

### 5.11 Testes e controlo de qualidade
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| TST-01 | Sonnet (high) | Opus | Infraestrutura de que dependem todos os testes |
| TST-02 | Opus (medium) | Opus (sessão nova) | E2E estáveis exigem cuidado |
| TST-03 | Opus (high) | Opus (sessão nova) | A matriz tem de cobrir toda a política da AUT-05 |
| TST-04 | Haiku (medium) | Opus | Configuração de capturas, com especificação fechada |
| TST-05 | Haiku (medium) | Opus | Script de carga simples |

### 5.12 Segurança e otimização
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| SEG-01 | Opus (high) | Opus (sessão nova) | Configuração de segurança padrão |
| SEG-02 | Opus (high) | Opus (sessão nova) | Ataques a uploads e a imagens |
| SEG-03 | Opus (high) | Opus (sessão nova) | Auditoria completa: raciocínio adversarial |
| SEG-04 | Opus (high) | Opus (sessão nova) | Implementação de prazos definidos |
| SEG-05 | Opus (high) | Opus (sessão nova) | Diagnóstico de desempenho em várias camadas |

### 5.13 Deploy e documentação
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| DEP-01 | Opus (medium) | Opus (sessão nova) | Dockerfiles multi-etapa |
| DEP-02 | Opus (high) | Opus (sessão nova) | Deploy com segredos e *rollback* |
| DEP-03 | Opus (medium) | Opus (sessão nova) | Backups e ensaio de restauro |
| DEP-04 | Haiku (medium) | Opus | Configuração padrão de métricas |
| DEP-05 | Opus (medium) | Opus (sessão nova) e utilizador | Documentação extensa de baixo risco; não é uma tarefa pequena |
| DEP-06 | Haiku (medium) | Opus | Documentação técnica a partir do código existente |

## 6. Totais das tarefas por executar

| Modelo e esforço | Tarefas |
|---|---|
| Opus 5.6 em `high` | 30 |
| Opus 5.6 em `medium` | 33 |
| Haiku 5.5 em `medium` | 7 |
| **Total** | **70** |

As 10 tarefas restantes (das 80 do plano) estão concluídas. As tarefas `[VISUAL]` e a DEP-05 são também validadas pelo utilizador.

## 7. Regras de escalamento

1. **Falha nos critérios de aceitação:** corrigir com o mesmo modelo e esforço, a partir do relatório de falhas (máximo de 2 tentativas).
2. **Segunda falha:**
   - uma tarefa do Haiku passa para o Opus em `medium`;
   - uma tarefa do Opus em `medium` passa para `high`.
3. **Falha do Opus em `high`:** suspender a tarefa, registar o bloqueio em `STATUS.md` e informar o utilizador com o diagnóstico. Não é permitido subir o esforço acima de `high` nem usar o Fable.
4. ***Debugging* de um erro em CI ou num teste:** começa em `medium`; se a causa raiz não for identificada em 2 tentativas, passa para `high`.

## 8. Revisão desta atribuição

Podem propor-se alterações, com justificação. A alteração só é aplicada depois de registada nesta tabela. Passar uma tarefa do Haiku para o Opus fora das regras do ponto 7, usar outro modelo ou alterar as regras de esforço exige aprovação do utilizador.
