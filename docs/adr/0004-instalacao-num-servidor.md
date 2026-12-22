# ADR-0004: Instalação num só servidor

- **Estado:** proposto (tarefas DEP-01, DEP-03 e SEG-01, a aguardar revisão)
- **Data:** 2026-12-22
- **Âmbito:** `infra/docker/prod.Dockerfile`, `infra/docker/Caddyfile`, `infra/deploy`, `apps/api/src/infra/storage.ts`

## Contexto

A produção corre num servidor virtual na União Europeia, com Docker Compose (P22). A P5 previa armazenamento compatível com S3, e em desenvolvimento usa-se o MinIO. O [repositório do MinIO](https://github.com/minio/minio) indica que já não é mantido e que deixou de publicar versões compiladas (consultado em 2026-12-22).

## Decisão

1. **Imagens numa pasta do servidor**, num volume do Docker, e não no MinIO. Um serviço sem correções de segurança não deve ir para produção, e com um só servidor não traz vantagens. A interface `ObjectStorage` mantém-se: basta definir as variáveis `S3_*`, em vez de `STORAGE_DIR`, para passar para um serviço S3 na União Europeia.
2. **Caddy** à frente: HTTPS automático, ficheiros do site e proxy para a API. É o único serviço com portas publicadas.
3. **Rede interna sem saída para a Internet** para a API e a base de dados.
4. **Contentores com o mínimo de privilégios:** API com utilizador próprio, sistema de ficheiros só de leitura, sem capacidades do sistema e sem ferramentas de desenvolvimento.
5. **Política de segurança de conteúdo sem `unsafe-inline`.** O único script em linha (o tema, antes da primeira pintura) é autorizado pelo seu resumo criptográfico, calculado na construção.
6. **Contas desligadas** (`ACCOUNTS_ENABLED=false`) enquanto não houver serviço de e-mail nem política de privacidade. As rotas de registo e login não existem nessa instalação.
7. **Imagens construídas no próprio servidor**, a partir do repositório. Evita publicar imagens e gerir credenciais nesta fase.
8. **Cópias cifradas com chave pública** (`age`): quem entrar no servidor não consegue ler as cópias antigas.

## Consequências

- Mudar para vários servidores exige passar as imagens para S3 e os limites de pedidos para um armazenamento partilhado.
- O MinIO continua em desenvolvimento e nos testes, só na máquina de quem programa. Convém substituí-lo quando houver ocasião.
- Construir no servidor demora mais e pede mais memória do que descarregar imagens prontas. A DEP-02 pode passar a construí-las na integração contínua.
- Os cabeçalhos de segurança estão no Caddy, e não num plugin da API como previa a SEG-01, para abrangerem também o site.
