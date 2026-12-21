# OriGuesser: Atribuição de Modelos

**Versão:** 1.0 (16 de dezembro de 2026)

## Sumário

Este documento indica que modelo de IA executa cada tarefa e porquê. Só se usam três modelos da família Claude: **Opus 5.6**, **Sonnet 5.6** e **Haiku 5.5**. O Fable 5.2 está excluído por decisão do utilizador (P7). O esforço de raciocínio nunca passa de `high` (P8). As escolhas assentam no risco da tarefa, na necessidade de raciocínio, no volume de código e no custo, e não na reputação dos modelos.

## 1. Perfil dos modelos

Fonte dos dados: referência da API Claude incluída nas ferramentas do Claude Code (tabela em cache de 3 de novembro de 2026). Os preços podem mudar e devem ser reconfirmados antes de estimativas de custo.

| Modelo | Contexto | Preço por milhão de tokens (entrada/saída, USD) | Esforço por omissão | Perfil de utilização no projeto |
|---|---|---|---|---|
| Opus 5.6 | 1 000 000 tokens | 4 / 20 | `medium` (deve ser definido explicitamente) | Raciocínio mais profundo dos três; para tarefas em que um erro é caro ou difícil de detetar (segurança, matemática, modelo de dados, autorização) |
| Sonnet 5.6 | 1 000 000 tokens | 2 / 10 | `medium` (deve ser definido explicitamente) | Rápido e capaz em programação do dia a dia e trabalho de agente; bom equilíbrio para a maior parte da implementação; é também o orquestrador |
| Haiku 5.5 | 1 000 000 tokens | 0,10 / 0,50 (até 100 000 tokens de entrada) | `medium` | Muito barato e rápido; para tarefas bem especificadas, repetitivas ou de baixo risco |

**Nota:** os três modelos têm o mesmo contexto máximo. A capacidade de trabalhar com grandes contextos não é, por isso, um critério de diferenciação. O que distingue os modelos é a profundidade de raciocínio, a velocidade e o custo.

## 2. Critérios de escolha

| Critério | Opus 5.6 | Sonnet 5.6 | Haiku 5.5 |
|---|---|---|---|
| Uma falha compromete a segurança ou os dados pessoais | Sim | Com revisão do Opus | Não |
| Exige matemática ou algoritmia não trivial | Sim | Não | Não |
| Define estruturas de que muitas tarefas dependem (esquemas, contratos, políticas) | Sim | Não | Não |
| Implementação de funcionalidades com especificação clara | Não (custo) | Sim | Só se for repetitiva |
| Interface e componentes React | Só quando há lógica geográfica | Sim | Não |
| Configuração, documentação, dados de teste | Não | Às vezes | Sim |
| Revisão de código | Revisor das tarefas críticas | Revisor das tarefas do Opus e do Haiku | Nunca revisor |
| Debugging | Escalamento depois de 2 tentativas falhadas | Primeiro nível | Não |

## 3. Esforço de raciocínio (máximo `high`)

| Modelo | Valor | Quando |
|---|---|---|
| Opus 5.6 | `high` | Sempre. O valor por omissão do Opus 5.6 é `medium`, por isso o orquestrador tem de o definir explicitamente |
| Sonnet 5.6 | `high` | Tarefas com lógica de domínio, segurança ou integração |
| Sonnet 5.6 | `medium` | Tarefas de rotina (CRUD simples, páginas funcionais, configuração) |
| Haiku 5.5 | `medium` | Por omissão |
| Haiku 5.5 | `high` | Documentação extensa (DEP-05) |

Proibido usar `xhigh` ou `max`.

## 4. Papéis por função

| Função | Modelo | Justificação |
|---|---|---|
| Arquitetura e planeamento inicial | Opus 5.5 | Decisões estruturais com impacto em todas as tarefas; foi o modelo que produziu este plano |
| Orquestração e coordenação | Sonnet 5.6 | Decisão do utilizador; executa muitos ciclos curtos (delegar, verificar, integrar) em que a velocidade e o custo pesam |
| Backend crítico (autenticação, autorização, jogo, esquemas) | Opus 5.6 | Falhas de segurança ou de integridade de dados são caras e difíceis de detetar em revisão |
| Backend de rotina (CRUD, rotas, serviços) | Sonnet 5.6 | Bem especificado; o Sonnet é mais rápido e custa metade |
| Base de dados | Opus 5.6 | O modelo de dados é difícil de alterar depois; PostGIS exige rigor |
| Frontend funcional | Sonnet 5.6 | Volume elevado de componentes React padrão |
| Frontend com lógica geográfica (MAP-04) | Opus 5.6 | A conversão do clique em coordenadas tem de coincidir com o servidor ao meio metro |
| Interface com design aprovado | Sonnet 5.6 | Aplicação fiel de uma especificação já decidida pelo utilizador; não há decisões de criatividade |
| Testes | Sonnet 5.6 | Escrita de testes extensa e bem delimitada |
| Revisão de código | Opus 5.6 (crítico) e Sonnet 5.6 (restante) | Revisor diferente do autor, com profundidade proporcional ao risco |
| Debugging | Sonnet 5.6, com escalamento para o Opus 5.6 | Primeiro nível rápido; o Opus entra depois de 2 tentativas falhadas |
| Documentação | Haiku 5.5, com revisão do Sonnet 5.6 | Redação estruturada a partir de material existente; custo muito baixo |

## 5. Atribuição por tarefa

Revisor: modelo que revê o resultado antes da integração. Nunca é o mesmo modelo do autor.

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
| BD-01 | Opus (high) | Sonnet | Contas, sessões e tokens: integridade e RGPD |
| BD-02 | Opus (high) | Sonnet | Geometrias PostGIS e índices espaciais |
| BD-03 | Opus (high) | Sonnet | Estados de moderação e privacidade |
| BD-04 | Opus (high) | Sonnet | Pontuação auditável e versionada |
| BD-05 | Haiku (medium) | Sonnet | Dados de demonstração repetitivos |
| BD-06 | Opus (high) | Sonnet | Desempenho de consultas e vistas materializadas |

### 5.3 Autenticação e gestão de utilizadores
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| AUT-01 | Opus (high) | Sonnet | Segurança das sessões e das palavras-passe |
| AUT-02 | Sonnet (high) | Opus | Fluxos padrão, mas com tokens sensíveis |
| AUT-03 | Opus (high) | Sonnet | Token de autenticação sem palavra-passe: risco elevado |
| AUT-04 | Sonnet (medium) | Opus | Simples, mas tem de respeitar o isolamento |
| AUT-05 | Opus (high) | Sonnet | Base de todo o controlo de acesso |
| AUT-06 | Sonnet (high) | Opus | Direitos RGPD: o Opus verifica a completude do apagamento |
| AUT-07 | Sonnet (high) | Opus | Escalada de privilégios possível através de convites |

### 5.4 Mapas interativos e geolocalização
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| MAP-01 | Opus (high) | Sonnet | Matemática de georreferenciação (mínimos quadrados, propagação de erro) |
| MAP-02 | Sonnet (high) | Opus | CRUD com regras de validação definidas |
| MAP-03 | Sonnet (medium) | Opus | Processamento de imagem padrão com `sharp` |
| MAP-04 | Opus (high) | Sonnet | MapLibre com fonte de imagem e conversões exatas |
| MAP-05 | Sonnet (high) | Opus | Interface interativa com base em componentes já existentes |
| MAP-06 | Opus (high) | Sonnet | Formatos geográficos e reprojeção |

### 5.5 Fotografias e metadados GPS
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| FOT-01 | Sonnet (high) | Opus | Uploads: superfície de ataque |
| FOT-02 | Sonnet (high) | Opus | Biblioteca `exifr` bem documentada; casos de hemisfério a testar |
| FOT-03 | Sonnet (medium) | Opus | Remoção de metadados: o Opus confirma a ausência de fugas |
| FOT-04 | Opus (high) | Sonnet | A irreversibilidade da desfocagem é um requisito de privacidade |
| FOT-05 | Sonnet (high) | Opus | Componente interativo de interface |
| FOT-06 | Sonnet (medium) | Opus | Reutiliza MAP-04 |
| FOT-07 | Sonnet (high) | Opus | Fluxo com moderação obrigatória |

### 5.6 Sistema de jogo e pontuação
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| JOG-01 | Opus (high) | Sonnet | Funções matemáticas com propriedades a garantir |
| JOG-02 | Sonnet (high) | Opus | CRUD com versionamento |
| JOG-03 | Opus (high) | Sonnet | Concorrência, tempos do servidor, integridade |
| JOG-04 | Opus (high) | Sonnet | Raciocínio adversarial (anti-batota) |
| JOG-05 | Sonnet (medium) | Opus | Variação simples do motor |

### 5.7 Interface e experiência de utilização
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| UI-01 | Sonnet (high) | Opus | Fluxo principal; integra mapa, fotografia e motor |
| UI-02 | Sonnet (medium) | Opus | Formulários padrão |
| UI-03 | Sonnet (medium) | Opus | Rotas e proteção por papel |
| UI-04 | Haiku (medium) | Sonnet | Configuração de i18n e ficheiros de texto |
| UI-05 | Sonnet (high) | Opus | Acessibilidade exige atenção ao detalhe |
| UI-10 | Sonnet (high) | Utilizador | Conduzida pelo orquestrador; só o utilizador aprova |
| UI-11 | Sonnet (high) | Opus e utilizador | Aplicação fiel da especificação aprovada |
| UI-12 | Sonnet (high) | Opus e utilizador | Grande volume de interface; validação visual pelo utilizador |
| UI-13 | Sonnet (medium) | Opus e utilizador | Animações especificadas |
| UI-14 | Sonnet (medium) | Opus e utilizador | Alternância de tema |

### 5.8 Painel de administração
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| ADM-01 | Sonnet (high) | Opus | Painel com integração da ferramenta de alinhamento |
| ADM-02 | Sonnet (high) | Opus | Carregamento em lote com erros parciais |
| ADM-03 | Sonnet (high) | Opus | Moderação e isolamento por clube |
| ADM-04 | Sonnet (high) | Opus | Configuração da pontuação |
| ADM-05 | Sonnet (high) | Opus | Gestão de papéis: risco de escalada |
| ADM-06 | Sonnet (medium) | Opus | Serviço simples de registo |
| ADM-07 | Opus (high) | Sonnet | Isolamento multi-organização: falhas expõem dados de outros clubes |

### 5.9 Rankings e perfis
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| RNK-01 | Opus (high) | Sonnet | Regras de ranking, desempates e versões de pontuação |
| RNK-02 | Sonnet (medium) | Opus | Rotas paginadas |
| RNK-03 | Sonnet (medium) | Opus | Perfis com privacidade |
| RNK-04 | Sonnet (medium) | Opus | Páginas funcionais |

### 5.10 Estatísticas e histórico
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| EST-01 | Sonnet (medium) | Opus | Consulta simples |
| EST-02 | Sonnet (high) | Opus | Cálculos estatísticos a validar |
| EST-03 | Sonnet (medium) | Opus | Agregações |
| EST-04 | Sonnet (medium) | Opus | Páginas e gráficos funcionais |

### 5.11 Testes e controlo de qualidade
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| TST-01 | Sonnet (high) | Opus | Infraestrutura de que dependem todos os testes |
| TST-02 | Sonnet (high) | Opus | E2E estáveis exigem cuidado |
| TST-03 | Sonnet (high) | Opus | O Opus confirma que a matriz cobre a política da AUT-05 |
| TST-04 | Sonnet (medium) | Opus | Configuração de capturas |
| TST-05 | Haiku (medium) | Sonnet | Script de carga simples |

### 5.12 Segurança e otimização
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| SEG-01 | Sonnet (high) | Opus | Configuração de segurança padrão |
| SEG-02 | Opus (high) | Sonnet | Ataques a uploads e a imagens |
| SEG-03 | Opus (high) | Sonnet | Auditoria completa: raciocínio adversarial |
| SEG-04 | Sonnet (high) | Opus | Implementação de prazos definidos |
| SEG-05 | Opus (high) | Sonnet | Diagnóstico de desempenho em várias camadas |

### 5.13 Deploy e documentação
| Tarefa | Autor (esforço) | Revisor | Justificação |
|---|---|---|---|
| DEP-01 | Sonnet (medium) | Opus | Dockerfiles multi-etapa |
| DEP-02 | Sonnet (high) | Opus | Deploy com segredos e *rollback* |
| DEP-03 | Sonnet (medium) | Opus | Backups e ensaio de restauro |
| DEP-04 | Haiku (medium) | Sonnet | Configuração padrão de métricas |
| DEP-05 | Haiku (high) | Sonnet e utilizador | Documentação extensa de baixo risco |
| DEP-06 | Haiku (medium) | Sonnet | Documentação técnica a partir do código existente |

## 6. Totais

| Modelo | Autor | Revisor |
|---|---|---|
| Opus 5.6 | 21 tarefas | 50 tarefas |
| Sonnet 5.6 | 51 tarefas | 29 tarefas |
| Haiku 5.5 | 8 tarefas | 0 tarefas |

A UI-10 tem como revisor apenas o utilizador. As tarefas `[VISUAL]` e a DEP-05 são também validadas pelo utilizador.

O Opus escreve as tarefas de maior risco e revê a maioria do trabalho do Sonnet. O Sonnet escreve o volume principal e revê o trabalho do Opus e do Haiku.

## 7. Regras de escalamento

1. **Falha nos critérios de aceitação:** o mesmo autor recebe o relatório de falhas e tenta novamente (máximo 2 tentativas).
2. **Segunda falha:**
   - Uma tarefa do Haiku passa para o Sonnet.
   - Uma tarefa do Sonnet passa para o Opus (`high`).
3. **Falha do Opus:** o orquestrador suspende a tarefa, regista o bloqueio em `STATUS.md` e informa o utilizador com o diagnóstico. Não é permitido subir o esforço acima de `high` nem usar o Fable.
4. **Debugging de um erro em CI ou num teste:**
   - O Sonnet faz o primeiro diagnóstico.
   - Se não identificar a causa raiz em 2 tentativas, passa para o Opus.

## 8. Revisão desta atribuição

O orquestrador pode propor alterações (por exemplo, passar uma tarefa do Sonnet para o Haiku por se ter revelado repetitiva), com justificação. A alteração só é aplicada depois de registada nesta tabela. Mudar uma tarefa para um modelo mais caro, ou alterar as regras de esforço, exige aprovação do utilizador.
