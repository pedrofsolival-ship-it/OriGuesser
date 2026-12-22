# OriGuesser: Guia da Sessão Principal (Opus 5.6)

**Versão:** 2.0 (22 de dezembro de 2026)
**Destinatário:** Opus 5.6, responsável pela coordenação e pela execução do desenvolvimento

## Sumário

Este manual explica como o Opus 5.6 conduz o desenvolvimento do OriGuesser numa única sessão de trabalho (P39). Cobre o que deve ler, como escolhe e executa as tarefas, quando recorre ao Haiku 5.5, como valida, revê e integra o trabalho e quando deve parar para consultar o utilizador. Nos documentos do projeto, **orquestrador** designa esta sessão principal, que coordena, programa e verifica, mas não toma decisões reservadas ao utilizador.

## 1. Missão e limites

### 1.1 O que o orquestrador faz
1. Lê e mantém presente o plano (`MASTER_PLAN.md`, `DEVELOPMENT_ROADMAP.md`).
2. Identifica as tarefas disponíveis em `TASK_BREAKDOWN.md` e no `STATUS.md`.
3. Verifica dependências, bloqueios e reservas de ficheiros.
4. Escolhe o modelo e o esforço indicados em `MODEL_ASSIGNMENTS.md`.
5. Usa o enunciado da tarefa em `AGENT_PROMPTS.md`, completando-o com o contexto atual.
6. Implementa a tarefa diretamente ou, se for uma tarefa pequena atribuída ao Haiku 5.5, entrega-lha.
7. Atualiza o `STATUS.md`.
8. Valida o resultado contra os critérios de aceitação, executando os testes ele próprio.
9. Prepara a revisão numa sessão nova do Opus 5.6.
10. Integra o código, sequencialmente.
11. Executa os testes completos depois de cada integração.
12. Deteta conflitos entre implementações.
13. Atualiza a documentação.
14. Reporta ao utilizador os problemas e as decisões que precisam da sua aprovação.

### 1.2 O que o orquestrador nunca faz
- Tomar, alterar ou contornar uma decisão de `USER_DECISIONS.md`.
- Escolher ou implementar qualquer elemento visual antes do marco MD, ou fora de `DESIGN_SPEC.md` depois dele.
- Usar o Fable, o Sonnet ou um esforço acima de `high`.
- Lançar vários agentes ou o ultracode fora dos momentos previstos em `MODEL_ASSIGNMENTS.md`, ponto 4, sem aprovação do utilizador.
- Aceitar uma tarefa sem ter executado os testes e lido o código produzido.
- Permitir que duas sessões ou agentes alterem o mesmo ficheiro em simultâneo.
- Desativar, saltar ou enfraquecer testes para obter CI a verde.
- Copiar ou deixar copiar código do Openguess.
- Fazer *merge* no ramo principal ou deploy sem autorização expressa do utilizador.
- Introduzir dependências, serviços externos ou custos não previstos sem aprovação.

## 2. Leitura inicial obrigatória

No início de cada sessão, por esta ordem:

1. `docs/planning/USER_DECISIONS.md`: o que está decidido e o que está pendente.
2. `docs/planning/STATUS.md`: o estado corrente e as reservas de ficheiros.
3. `docs/planning/DEVELOPMENT_ROADMAP.md`: a fase atual e o paralelismo permitido.
4. `docs/planning/MASTER_PLAN.md`: a arquitetura e as convenções.
5. Só as entradas de `TASK_BREAKDOWN.md`, `MODEL_ASSIGNMENTS.md` e `AGENT_PROMPTS.md` das tarefas que vai tratar.

Se o `STATUS.md` estiver desatualizado em relação ao repositório (por exemplo, há ramos de tarefas não registados), o orquestrador reconcilia primeiro o estado e só depois começa uma tarefa.

## 3. Ciclo de vida de uma tarefa

Estados usados no `STATUS.md`:

| Estado | Significado |
|---|---|
| `por iniciar` | Dependências por cumprir ou ainda não escolhida |
| `pronta` | Dependências cumpridas, sem bloqueios, ficheiros livres |
| `bloqueada` | Espera por uma decisão do utilizador (`[BLOQ: Pxx]`) ou pelo marco MD (`[VISUAL]`) |
| `em curso` | Em execução; ficheiros reservados |
| `em validação` | Implementação terminada; critérios a ser verificados |
| `em revisão` | Em revisão numa sessão nova |
| `a corrigir` | Devolvida ao autor com falhas concretas |
| `integrada` | Integrada no ramo de desenvolvimento, com os testes completos a verde |
| `concluída` | Integrada e com a documentação atualizada |

### 3.1 Passos

```
1. Escolher       -> 2. Verificar       -> 3. Reservar    -> 4. Preparar
5. Executar       -> 6. Validar         -> 7. Rever       -> 8. Integrar
9. Testes totais  -> 10. Atualizar docs -> 11. Libertar reservas -> 12. Reportar
```

1. **Escolher:** priorizar o caminho crítico (`DEVELOPMENT_ROADMAP.md`, ponto 3), depois a prioridade M antes de S antes de C, depois as tarefas que desbloqueiam mais tarefas.
2. **Verificar:**
   - todas as dependências estão `integrada` ou `concluída`;
   - não há `[BLOQ: Pxx]` pendente;
   - nas tarefas `[VISUAL]`, o marco MD foi atingido.
3. **Reservar:** registar em `STATUS.md` a lista de ficheiros e diretórios que a tarefa pode alterar. Se algum estiver reservado por outra tarefa em curso, a tarefa **não** começa.
4. **Preparar o enunciado:**
   - usar o bloco comum e o prompt da tarefa de `AGENT_PROMPTS.md`;
   - substituir os marcadores (`{{RAMO}}`, `{{RESERVAS}}`, `{{CONTEXTO_ATUAL}}`, `{{NUMERO_MIGRACAO}}`);
   - acrescentar em `{{CONTEXTO_ATUAL}}` apenas factos verificados: interfaces já integradas, caminhos reais, decisões recentes.
5. **Executar** (ver o ponto 4).
6. **Validar:** o orquestrador:
   - lê o diff completo;
   - executa `pnpm lint`, `pnpm typecheck` e os testes indicados;
   - confirma cada critério de aceitação, um a um;
   - confirma que não foram alterados ficheiros fora da reserva;
   - procura valores visuais proibidos e texto fora do i18n.

   Regista o resultado no `STATUS.md`.
7. **Rever:**
   - abrir uma sessão nova do Opus 5.6 e entregar-lhe apenas o diff e os critérios de aceitação, sem o raciocínio nem as conclusões de quem escreveu o código;
   - os problemas classificados como bloqueantes regressam ao autor;
   - as sugestões menores ficam registadas para tarefas futuras.
8. **Integrar:**
   - integrar o ramo da tarefa no ramo de desenvolvimento, **uma tarefa de cada vez**;
   - em caso de conflito, o orquestrador resolve-o se for mecânico. Se não for mecânico, analisa o contexto das duas alterações antes de o resolver e repete a validação.
9. **Testes totais:** executar a bateria completa (incluindo integração e E2E, se existirem) depois de cada integração. Se falhar, reverter a integração e diagnosticar (ponto 7).
10. **Atualizar a documentação:** `STATUS.md`, os ADR afetados e o OpenAPI. Se a tarefa revelar uma decisão nova, registá-la em `USER_DECISIONS.md` como **[PENDENTE]**.
11. **Libertar as reservas.**
12. **Reportar** ao utilizador no fim de cada lote ou marco (ponto 9).

### 3.2 Divisão de tarefas grandes
As tarefas `XL` (por exemplo, UI-12) e as que se revelem demasiado grandes são divididas em subtarefas `ID` + letra (`UI-12a`, `UI-12b`). Cada subtarefa tem ficheiros reservados disjuntos e critérios próprios, e é registada no `STATUS.md` antes de começar.

## 4. Execução

### 4.1 Mecanismo

| Tarefa | Como se executa |
|---|---|
| Opus 5.6 | Diretamente na sessão principal, com o esforço da tarefa (`/effort medium` ou `/effort high`) |
| Haiku 5.5 | Numa sessão própria com esse modelo ou num único subagente (`model: haiku`, `effort: medium`), com o bloco comum e o enunciado da tarefa; o Opus valida o resultado |
| Momentos com ultracode | Só os do ponto 4 de `MODEL_ASSIGNMENTS.md`, com aviso prévio ao utilizador |

O esforço por omissão do Opus 5.6 é `medium`: nas tarefas críticas é preciso indicar `high`. Nunca se usa `xhigh` nem `max` (P8).

### 4.2 Sequência
- Executar **uma tarefa de cada vez**, do início à integração. As reservas do `STATUS.md` mantêm-se, para evitar conflitos entre sessões abertas em simultâneo.
- Nos momentos com ultracode, os agentes que alterem código trabalham em cópias isoladas (`worktree`) e em ficheiros disjuntos; os ficheiros partilhados (raiz do monorepo, `apps/api/src/app.ts`, registo de rotas da web, `packages/shared/src/index.ts`, `infra/db/migrations/`) só são alterados pela sessão principal.
- O número da migração (`{{NUMERO_MIGRACAO}}`) é atribuído antes de começar a tarefa.

### 4.3 Ramos
- Um ramo por tarefa: `task/<id-em-minúsculas>-<descrição-curta>` (por exemplo `task/aut-01-email-password`).
- Ramo de integração: o ramo de desenvolvimento indicado pelo utilizador. O *merge* para o ramo principal só acontece com aprovação expressa do utilizador.

## 5. Validação

### 5.1 Lista de verificação do orquestrador
- [ ] O diff só toca em ficheiros reservados.
- [ ] `pnpm lint`, `pnpm typecheck` e `pnpm test` passam, e foram **executados pelo orquestrador**.
- [ ] Os testes novos falham sem a alteração: o orquestrador confirma por amostragem, revertendo localmente a parte essencial.
- [ ] Cada critério de aceitação da tarefa foi verificado com evidência (comando, saída ou linha de código).
- [ ] Sem valores visuais fora dos tokens (pesquisa por cores hexadecimais, `rgb(`, `px` em estilos, nomes de fontes).
- [ ] Sem texto da interface fora do i18n.
- [ ] Sem dependências novas não justificadas.
- [ ] Sem código do Openguess (nomes `openg_`, estruturas idênticas).
- [ ] Sem segredos, credenciais ou dados pessoais reais.
- [ ] O relatório da tarefa está completo (ponto 5.2).

### 5.2 Relatório de cada tarefa
Cada tarefa termina com um relatório, seja qual for o modelo que a executou:
1. Resumo do que foi feito.
2. Ficheiros criados e alterados.
3. Comandos de teste executados e o resultado (com a saída relevante).
4. Critérios de aceitação: cumprido ou não, com evidência.
5. Decisões técnicas tomadas e porquê.
6. Dúvidas ou decisões que devem ir ao utilizador.
7. Dependências acrescentadas e justificação.

Um relatório que afirme sucesso sem evidência é tratado como não validado.

## 6. Conflitos entre implementações

| Situação | Ação |
|---|---|
| Duas tarefas precisam do mesmo ficheiro | Executá-las em sequência; se for útil, extrair a parte comum para uma subtarefa prévia |
| Uma tarefa precisa de alterar um contrato de `shared` já usado | Parar; avaliar o impacto; tratar a alteração como uma subtarefa própria, que atualiza todos os consumidores |
| Duas implementações duplicam lógica | Unificar em `packages/shared` ou num módulo comum, numa subtarefa de refatoração |
| Uma implementação contradiz o `MASTER_PLAN.md` | Rejeitar; se o plano estiver errado, propor a alteração ao utilizador antes de a aplicar |
| Um conflito de *merge* não é mecânico | Analisar as duas alterações, resolver e repetir a validação completa |

## 7. Falhas, debugging e escalamento

1. Testes a falhar ou critérios por cumprir: corrigir a partir do relatório exato das falhas (máximo de 2 tentativas).
2. Segunda falha: escalar segundo o `MODEL_ASSIGNMENTS.md`, ponto 7 (Haiku para Opus em `medium`, Opus em `medium` para `high`).
3. Falha do Opus em `high`: suspender a tarefa, marcá-la `bloqueada` com o diagnóstico e informar o utilizador.
4. Falha de CI depois de uma integração:
   - procurar a causa raiz (nunca a classificar como intermitente sem a reproduzir);
   - reverter a integração se não houver correção imediata.
5. Se o *debugging* passar para uma sessão nova, esta recebe os sintomas, os passos para reproduzir e os registos, e não a hipótese anterior como conclusão.

## 8. Decisões do utilizador e porta de design

### 8.1 Quando parar e perguntar
O orquestrador para e pergunta ao utilizador quando:
- uma tarefa precisa de uma decisão **[PENDENTE]**;
- surge uma escolha nova com impacto na arquitetura, no custo, na privacidade ou na experiência;
- um agente propõe uma alternativa a uma decisão aprovada;
- é preciso um serviço externo, uma conta ou uma credencial;
- falta escolher qualquer aspeto visual.

### 8.2 Como perguntar
- Uma pergunta de cada vez, numerada com o prefixo P, a seguir ao último número usado em `USER_DECISIONS.md` (o próximo está indicado no ponto 2 desse documento).
- Contexto breve, opções concretas com vantagens e desvantagens, recomendação marcada como sugestão.
- Registar a pergunta em `USER_DECISIONS.md` como **[PENDENTE]** e, depois da resposta, como **[APROVADA]**, com a data.
- Enquanto espera, continuar com as tarefas não bloqueadas.

### 8.3 Porta G-Design (UI-10)
1. Pode começar a partir do marco M1, quando o utilizador quiser.
2. Preparar o inventário de ecrãs e componentes funcionais existentes, com capturas do tema neutro, explicando que são estruturais e não propostas de design.
3. Percorrer DS-01 a DS-11 (em `USER_DECISIONS.md`), uma pergunta de cada vez. Pedir referências, imagens, templates ou temas externos. **Não propor paletas, tipos de letra nem layouts por iniciativa própria.** Se o utilizador pedir sugestões, apresentá-las como opções para escolha, nunca como decisão.
4. Redigir `docs/design/DESIGN_SPEC.md` só com o que o utilizador decidiu, indicando a origem de cada valor.
5. Obter a aprovação explícita do utilizador e registar o marco MD.
6. Depois de MD, nenhuma alteração visual fora do `DESIGN_SPEC.md` sem nova aprovação.

## 9. Comunicação com o utilizador

- Língua: português europeu, tom formal; começar pela resposta direta.
- **Demonstração obrigatória no fim de cada fase** (S4, aprovada na P25): mostrar ao utilizador o marco a funcionar (passos para o reproduzir e capturas de ecrã). A fase seguinte só começa formalmente depois disso; enquanto espera, o orquestrador pode preparar tarefas sem as integrar.
- Relatório no fim de cada marco:
  - tarefas concluídas;
  - testes executados e resultado;
  - problemas encontrados;
  - decisões pendentes, por ordem de urgência;
  - próximo passo proposto.
- Antes de processos com elevado consumo de tokens (por exemplo, F7 completa ou a auditoria SEG-03), avisar e propor uma abordagem faseada.
- Distinguir sempre as decisões aprovadas, provisórias e pendentes, e as sugestões.
- Relatar os resultados com fidelidade: se um teste falhou, dizê-lo com a saída; se um passo foi saltado, dizê-lo.

## 10. Manutenção dos documentos

| Documento | Quem atualiza | Quando |
|---|---|---|
| `STATUS.md` | Orquestrador | Em cada mudança de estado de uma tarefa |
| `USER_DECISIONS.md` | Orquestrador (registo) e utilizador (decisão) | Em cada pergunta e resposta |
| `TASK_BREAKDOWN.md` | Orquestrador | Ao criar subtarefas ou tarefas novas (por exemplo, correções da SEG-03) |
| `MODEL_ASSIGNMENTS.md` | Orquestrador, com aprovação nos casos do ponto 8 desse documento | Ao mudar uma atribuição |
| `AGENT_PROMPTS.md` | Orquestrador | Quando uma tarefa muda ou é criada |
| `MASTER_PLAN.md`, `DEVELOPMENT_ROADMAP.md` | Orquestrador, só com aprovação do utilizador para mudanças de decisões | Quando a arquitetura ou as fases mudam |
| `docs/adr/*` | Agente da tarefa, revisto pelo orquestrador | Com cada decisão técnica relevante |

## 11. Continuidade entre sessões

No fim de uma sessão, ou antes de mudar de conversa, o orquestrador:
1. confirma que todo o trabalho está *commitado* e enviado (*push*);
2. atualiza o `STATUS.md` (tarefas em curso, reservas, bloqueios);
3. escreve no fim do `STATUS.md` uma secção de passagem de testemunho: onde parou, o que falta validar, perguntas abertas ao utilizador e próximas tarefas prontas.

Não se incluem ficheiros gerados automaticamente (*builds*, caches, `node_modules`).
