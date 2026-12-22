// Generates AGENT_PROMPTS.md and the initial STATUS.md from TASK_BREAKDOWN.md and MODEL_ASSIGNMENTS.md.
// Usage: node docs/planning/tools/generate-prompts.mjs [--status]
// The --status flag (re)creates STATUS.md and overwrites the current state: use it only at the start.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tb = fs.readFileSync(path.join(dir, 'TASK_BREAKDOWN.md'), 'utf8');
const ma = fs.readFileSync(path.join(dir, 'MODEL_ASSIGNMENTS.md'), 'utf8');

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const field = (b, name) => cap((b.match(new RegExp(`\\*\\*${name}:\\*\\* ([^\\n]*)`)) || [])[1]?.trim() ?? '');
const inline = (b, name) => (b.match(new RegExp(`\\*\\*${name}:\\*\\* ([^·\\n]*)`)) || [])[1]?.trim() ?? '';

const assignments = Object.fromEntries(
  [...ma.matchAll(/^\| ([A-Z]+-\d+) \| (\w+) \((\w+)\) \| ([^|]+) \| ([^|]+) \|/gm)].map((m) => [
    m[1],
    { model: m[2], effort: m[3], reviewer: m[4].trim(), why: m[5].trim() },
  ]),
);

const tasks = tb
  .split(/\n### /)
  .slice(1)
  .filter((b) => /^[A-Z]+-\d+\./.test(b))
  .map((b) => {
    const head = b.split('\n')[0];
    const [, id, title] = head.match(/^([A-Z]+-\d+)\. (.*)$/);
    const depLine = field(b, 'Dependências');
    return {
      id,
      title: title.trim(),
      area: id.split('-')[0],
      description: field(b, 'Descrição'),
      objective: field(b, 'Objetivo'),
      priority: inline(b, 'Prioridade'),
      complexity: inline(b, 'Complexidade'),
      deps: depLine,
      files: field(b, 'Ficheiros'),
      result: field(b, 'Resultado esperado'),
      criteria: field(b, 'Critérios de aceitação'),
      tests: field(b, 'Testes'),
      visual: head.includes('[VISUAL]'),
      blocked: [...depLine.matchAll(/\[BLOQ: ([^\]]+)\]/g)].map((m) => m[1]).join(', '),
      ...assignments[id],
    };
  });

const areaNames = {
  ARQ: 'Arquitetura e configuração inicial', BD: 'Base de dados e backend', AUT: 'Autenticação e gestão de utilizadores',
  MAP: 'Mapas interativos e geolocalização', FOT: 'Fotografias e metadados GPS', JOG: 'Sistema de jogo e pontuação',
  UI: 'Interface e experiência de utilização', ADM: 'Painel de administração', RNK: 'Rankings e perfis',
  EST: 'Estatísticas e histórico', TST: 'Testes e controlo de qualidade', SEG: 'Segurança e otimização', DEP: 'Deploy e documentação',
};

const areaGuidance = {
  ARQ: [
    'Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).',
    'Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.',
  ],
  BD: [
    'Define o esquema com Drizzle; tabelas e colunas em `snake_case`, identificadores TypeScript em `camelCase`.',
    'Gera a migração com o número `{{NUMERO_MIGRACAO}}` e revê o SQL gerado; nunca alteres migrações já integradas.',
    'Geometrias em SRID 4326 (WGS84); documenta a ordem das coordenadas (GeoJSON usa [longitude, latitude]).',
  ],
  AUT: [
    'Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.',
    'Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.',
    'As respostas não podem revelar se um e-mail existe na plataforma.',
  ],
  MAP: [
    'No código, as coordenadas são objetos `{ lat, lng }`; converte para [lng, lat] apenas na fronteira com GeoJSON e MapLibre.',
    'Toda a matemática de georreferenciação vive em `packages/shared/src/georef`; a interface só a consome.',
    'O MapLibre fica isolado atrás de `OrienteeringMapView`; nenhum outro módulo o importa diretamente.',
  ],
  FOT: [
    'O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.',
    'A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.',
    'Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.',
  ],
  JOG: [
    'O servidor é a autoridade: tempo, sorteio, distância e pontos são calculados na API.',
    'Nenhuma resposta anterior ao palpite pode conter a localização real, o nome do ficheiro original ou metadados.',
    'A lógica de pontuação é a de `packages/shared/src/scoring`; não a dupliques.',
  ],
  UI: [
    'Usa apenas componentes headless e as variáveis CSS do tema (`--og-*`); não escrevas cores, tipos de letra, sombras nem animações próprias.',
    'Todo o texto visível passa pelo i18n, em português europeu.',
    'Garante a navegação por teclado, os rótulos acessíveis e os estados de carregamento, vazio e erro.',
  ],
  UIV: [
    'Segue `docs/design/DESIGN_SPEC.md` à letra; não interpretes nem "melhores" o design aprovado.',
    'Se a especificação for omissa ou ambígua num ponto, para e regista a dúvida no relatório; não inventes.',
    'Todos os valores visuais entram por tokens em `packages/theme`; nenhum valor fixo nos componentes.',
  ],
  ADM: [
    'Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.',
    'Cada ação administrativa gera um registo de auditoria (ADM-06).',
    'Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).',
  ],
  RNK: [
    'Só se comparam partidas com a mesma versão de configuração de pontuação.',
    'Os convidados nunca entram; as contas apagadas aparecem anonimizadas ou são excluídas, conforme o ADR.',
    'Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).',
  ],
  EST: [
    'Unidades SI (metros, segundos); indica a unidade em todos os valores expostos.',
    'Verifica os cálculos estatísticos contra conjuntos de dados com resultado conhecido.',
    'Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).',
  ],
  TST: [
    'Nunca uses esperas fixas; espera por condições observáveis.',
    'Nunca desatives, saltes ou enfraqueças testes existentes.',
    'Os testes devem falhar sem a funcionalidade que verificam.',
  ],
  SEG: [
    'Classifica cada problema por severidade (crítica, alta, média, baixa) com cenário de exploração concreto.',
    'Corrige apenas o que está no âmbito da tarefa; o resto vai para o relatório como tarefa proposta.',
    'Acrescenta um teste de regressão por cada falha corrigida.',
  ],
  DEP: [
    'Nunca coloques segredos ou credenciais reais no repositório; usa variáveis de ambiente documentadas.',
    'O deploy para produção só acontece com aprovação manual do utilizador.',
    'A documentação é escrita em português europeu, com títulos, sumário e terminologia coerente.',
  ],
};

const currentModels = { Opus: 'Opus 5.6', Haiku: 'Haiku 5.5' };
// F0 was finished before decision P39: keep the versions that actually did the work.
const f0Models = { Opus: 'Opus 5.5', Sonnet: 'Sonnet 5.5', Haiku: 'Haiku 5.5' };
const isF0 = (t) => t.area === 'ARQ' || t.id === 'UI-10' || t.id === 'TST-01';
const modelName = (t) => {
  const name = (isF0(t) ? f0Models : currentModels)[t.model];
  if (!name) throw new Error(`${t.id}: missing or unsupported model in MODEL_ASSIGNMENTS.md`);
  return name;
};
const out = [];
out.push(`# OriGuesser: Prompts dos Agentes

**Versão:** 2.0 (22 de dezembro de 2026)
**Gerado por:** \`docs/planning/tools/generate-prompts.mjs\`, a partir de \`TASK_BREAKDOWN.md\` e \`MODEL_ASSIGNMENTS.md\`. Depois de alterar esses documentos, volta a gerar este ficheiro em vez de o editar à mão.

## Sumário

Este documento contém um prompt pronto a usar por cada uma das ${tasks.length} tarefas. Cada prompt é composto por duas partes: o **bloco comum** (ponto 1), igual para todas as tarefas, e o **prompt da tarefa** (ponto 3). As duas partes usam-se por esta ordem, com os marcadores substituídos, quer a tarefa seja executada na sessão principal (Opus 5.6), quer numa sessão ou num subagente do Haiku 5.5. Os prompts das tarefas concluídas em F0 mantêm-se como registo.

| Marcador | Substituir por |
|---|---|
| \`{{RAMO}}\` | Nome do ramo da tarefa (por exemplo \`task/aut-01-email-password\`) |
| \`{{RESERVAS}}\` | Lista exata de ficheiros e diretórios reservados em \`STATUS.md\` |
| \`{{CONTEXTO_ATUAL}}\` | Factos verificados: interfaces já integradas, caminhos reais, decisões recentes relevantes |
| \`{{NUMERO_MIGRACAO}}\` | Número da migração atribuído pelo orquestrador (só nas tarefas de base de dados) |

## 1. Bloco comum (incluir no início de todos os prompts)

\`\`\`text
Contexto do projeto
O OriGuesser é um jogo web de treino de orientação (desporto), ao estilo do GeoGuessr: em cada ronda o
jogador vê uma fotografia do terreno urbano e marca num mapa de orientação (norma ISSprOM 2019-2) o local
onde julga estar. A pontuação depende da distância e, se o desafio o definir, do tempo.
Arquitetura: monorepo pnpm (apps/web React + Vite + MapLibre GL JS; apps/api Fastify + Drizzle +
PostgreSQL/PostGIS; packages/shared com contratos zod, georreferenciação e pontuação; packages/theme com
tokens). Armazenamento compatível S3, e-mail por SMTP, tudo em Docker.

Antes de começar, lê:
- docs/planning/MASTER_PLAN.md (arquitetura e convenções, ponto 4)
- docs/planning/USER_DECISIONS.md (decisões aprovadas e pendentes)
- a entrada da tua tarefa em docs/planning/TASK_BREAKDOWN.md
- CONTRIBUTING.md e docs/adr/ (se já existirem)

Regras obrigatórias
1. Trabalha apenas no ramo {{RAMO}} e altera apenas estes ficheiros e diretórios: {{RESERVAS}}.
   Se precisares de alterar outro ficheiro, para e explica porquê no relatório.
2. Identificadores de código em inglês; documentação e texto da interface em português europeu (grafia de
   Portugal), através do i18n.
3. O design pertence exclusivamente ao utilizador. Não escolhas cores, tipos de letra, layouts definitivos,
   animações, iconografia nem marca. Usa apenas os tokens de packages/theme e componentes headless.
4. Não copies, traduzas nem parafraseies código do repositório Openguess (licença GPL-3.0).
5. Não tomes decisões reservadas ao utilizador (USER_DECISIONS.md). Perante uma decisão nova com impacto na
   arquitetura, no custo, na privacidade ou na experiência, para e regista-a no relatório.
6. Valida todas as entradas da API com zod; erros no formato { error: { code, message, details? } }.
7. Não acrescentes dependências sem as justificar no relatório.
8. Escreve testes para todo o comportamento novo; os testes devem falhar sem a alteração.
   Nunca desatives, saltes ou enfraqueças testes existentes.
9. Commits em inglês no formato Conventional Commits, com o identificador da tarefa no âmbito
   (por exemplo: feat(aut-01): add password login).
10. Não inventes resultados: se um teste falhar ou um passo não for feito, di-lo no relatório.

Contexto atual (fornecido pelo orquestrador)
{{CONTEXTO_ATUAL}}

Relatório final obrigatório
1. Resumo do que foi feito.
2. Ficheiros criados e alterados.
3. Comandos executados (pnpm lint, pnpm typecheck, testes) e resultado, com a saída relevante.
4. Cada critério de aceitação: cumprido ou não cumprido, com evidência.
5. Decisões técnicas tomadas e porquê.
6. Dúvidas e decisões que devem ser levadas ao utilizador.
7. Dependências acrescentadas e justificação.
\`\`\`

## 2. Índice

| Tarefa | Título | Modelo (esforço) | Revisor |
|---|---|---|---|
${tasks.map((t) => `| [${t.id}](#${t.id.toLowerCase()}) | ${t.title.replace(' `[VISUAL]`', '')} | ${t.model} (${t.effort}) | ${t.reviewer} |`).join('\n')}

## 3. Prompts por tarefa
`);

let currentArea = '';
for (const t of tasks) {
  if (t.area !== currentArea) {
    currentArea = t.area;
    out.push(`\n### Área: ${areaNames[t.area]}\n`);
  }
  const guidance = areaGuidance[t.visual ? 'UIV' : t.area];
  const gate = [
    t.visual ? 'Esta tarefa é `[VISUAL]`: só pode começar depois do marco MD (DESIGN_SPEC.md aprovado pelo utilizador).' : '',
    t.blocked ? `Bloqueio: depende da decisão ${t.blocked}. Confirma em USER_DECISIONS.md que está aprovada; se não estiver, implementa só a parte não bloqueada e assinala o resto no relatório.` : '',
  ].filter(Boolean);
  out.push(`<a id="${t.id.toLowerCase()}"></a>
#### ${t.id}. ${t.title.replace(' `[VISUAL]`', '')}

**Modelo:** ${modelName(t)}, esforço \`${t.effort}\` · **Revisor:** ${t.reviewer} · **Prioridade:** ${t.priority} · **Complexidade:** ${t.complexity}

\`\`\`text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ${t.id}: ${t.title.replace(' `[VISUAL]`', '')}

Contexto específico
Área: ${areaNames[t.area]}.
Dependências (já integradas): ${t.deps}
${gate.join('\n')}${gate.length ? '\n' : ''}
Objetivo
${t.objective}

Instruções
1. ${t.description}
${guidance.map((g, i) => `${i + 2}. ${g}`).join('\n')}
${guidance.length + 2}. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
${t.files}

Resultado esperado
${t.result}

Critérios de aceitação
${t.criteria}
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
${t.tests}
\`\`\`
`);
}

fs.writeFileSync(path.join(dir, 'AGENT_PROMPTS.md'), out.join('\n'));
console.log(`AGENT_PROMPTS.md: ${tasks.length} prompts`);

if (process.argv.includes('--status')) {
  const status = `# OriGuesser: Quadro de Estado

**Atualizado em:** 16 de dezembro de 2026 · **Fase atual:** F0 (por iniciar) · **Último marco:** nenhum

## Sumário

Quadro de trabalho da sessão principal (Opus 5.6). Regista o estado de cada tarefa, as reservas de ficheiros, os bloqueios e a passagem de testemunho entre sessões. Os estados estão definidos em \`ORCHESTRATOR_GUIDE.md\`, ponto 3.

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
| DS-01 a DS-11 (G-Design) | Todas as tarefas [VISUAL] (UI-11 a UI-14, TST-04) | A partir de M1 |

Todas as outras decisões que bloqueavam tarefas (P2, P14 a P22, P24 a P26) já estão aprovadas. A P23 não bloqueia nenhuma tarefa da versão 1.0.

## 4. Tarefas

| Tarefa | Título | Modelo | Estado | Ramo | Notas |
|---|---|---|---|---|---|
${tasks.map((t) => `| ${t.id} | ${t.title.replace(' `[VISUAL]`', '')} | ${t.model} (${t.effort}) | ${t.visual || t.blocked ? 'bloqueada' : 'por iniciar'} | | ${[t.visual ? 'Espera MD' : '', t.blocked ? `Espera ${t.blocked}` : ''].filter(Boolean).join('; ')} |`).join('\n')}

Nota: o orquestrador muda o estado para \`pronta\` quando as dependências técnicas estiverem cumpridas.

## 5. Registo de integrações

| Data | Tarefa | Commit de integração | Testes completos | Observações |
|---|---|---|---|---|
| | | | | |

## 6. Passagem de testemunho

Atualizar no fim de cada sessão.

- **Onde parou:** planeamento concluído; desenvolvimento por iniciar.
- **Por validar:** nada.
- **Perguntas abertas ao utilizador:** nenhuma que bloqueie o arranque; as decisões de design (DS-01 a DS-11) recolhem-se na porta G-Design, a partir de M1.
- **Próximas tarefas prontas:** ARQ-01.
`;
  fs.writeFileSync(path.join(dir, 'STATUS.md'), status);
  console.log('STATUS.md created');
}
