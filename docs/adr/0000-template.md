# ADR-NNNN: Título curto da decisão

- **Estado:** proposto | aceite | rejeitado | substituído por ADR-NNNN
- **Data:** AAAA-MM-DD
- **Âmbito:** pacote, módulo ou área afetada (por exemplo, `packages/shared`)
- **Tarefa:** identificador da tarefa de origem (por exemplo, ARQ-02)
- **Decisões do utilizador relacionadas:** identificadores em `docs/planning/USER_DECISIONS.md` (por exemplo, P10, P32), ou «nenhuma»

## Sumário

Duas ou três frases com a decisão e o seu efeito principal. Quem só ler este parágrafo deve perceber o que mudou.

## Contexto

O problema, as restrições e os factos que levam à decisão (versões, decisões aprovadas, limites técnicos). Indicar a origem de cada facto (documento, ficheiro ou ligação consultada).

## Decisão

O que se decide, em frases afirmativas e verificáveis. Usar subtítulos numerados quando houver várias regras e tabelas para dados comparáveis. Os identificadores de código ficam em inglês; o texto, em português europeu.

## Alternativas consideradas

| Alternativa | Vantagens | Desvantagens | Motivo da rejeição |
|---|---|---|---|
| Opção A | | | |

## Consequências

- Positivas:
- Negativas:
- Limitações conhecidas:

## Decisões complementares e dúvidas em aberto

Decisões menores tomadas na revisão e questões que ficam para outra tarefa. Uma decisão que pertença ao utilizador (`USER_DECISIONS.md`) não se toma aqui: regista-se como decisão pendente e aguarda aprovação.

## Notas de utilização do modelo

1. Copiar este ficheiro para `docs/adr/NNNN-descricao-curta.md`, com o número seguinte ao último existente (quatro algarismos).
2. Os ADR escritos em tarefas ficam com o estado «proposto». Quem os aceita, e quando, está por definir (ver as dúvidas em aberto do ADR-0001).
3. Proposto: atualiza-se quando a decisão muda. Aceite: substitui-se por um ADR novo e o antigo só muda de estado, para «substituído por ADR-NNNN». Correções de erros de escrita ou de factos são permitidas.
4. O orquestrador atualiza a lista em `docs/adr/0001-architecture.md` (ponto 5, «Registos de decisão») ao integrar a tarefa.
