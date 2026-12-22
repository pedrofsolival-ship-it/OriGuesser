# Instalar e atualizar o OriGuesser num servidor

## Sumário

O OriGuesser instala-se num só servidor virtual (VPS), com Docker (P22). Quatro comandos chegam para criar a configuração, instalar, carregar conteúdo e atualizar. O HTTPS é automático. A publicação de teste funciona só com convidados: não há contas nem se recolhem endereços de e-mail.

## 1. O que é preciso

| Requisito | Detalhe |
|---|---|
| Servidor | Linux (Debian ou Ubuntu), processador **x86-64** (a imagem do PostGIS não existe para ARM), localizado na União Europeia |
| Memória e disco | Estimativa: 4 GB de memória e 40 GB de disco. Em repouso, os serviços ocuparam cerca de 140 MB no ensaio de 2026-12-22; a memória é precisa sobretudo para construir as imagens |
| Domínio | Um nome, por exemplo `teste.exemplo.pt`, com um registo DNS do tipo **A** para o endereço IPv4 do servidor. **Não criar registo AAAA** (IPv6): os limites de pedidos por endereço deixariam de ser fiáveis |
| Portas abertas | 80 e 443 (TCP) e 443 (UDP). A 22 serve para a administração |

A escolha do fornecedor é do utilizador, antes de qualquer contratação (DEP-02).

## 2. Preparar o servidor (uma vez)

Instalar o Docker segundo as instruções oficiais para [Ubuntu](https://docs.docker.com/engine/install/ubuntu/) ou [Debian](https://docs.docker.com/engine/install/debian/). Depois:

```bash
sudo apt install git age openssl
```

```bash
git clone https://github.com/pedrofsolival-ship-it/OriGuesser.git
```

Os comandos seguintes executam-se na pasta `OriGuesser`, com um utilizador que possa usar o Docker.

**ALERTA:** o Docker publica portas sem passar pelas regras do `ufw` ([documentação](https://docs.docker.com/engine/network/packet-filtering-firewalls/)). Esta instalação só publica a 80 e a 443; a base de dados e a API não ficam acessíveis de fora. Se o fornecedor tiver uma *firewall* própria, usá-la para fechar tudo o resto.

## 3. Instalar

Criar primeiro a chave das cópias de segurança **no computador pessoal** (ver [BACKUP.md](BACKUP.md)) e copiar só a parte pública, que começa por `age1`.

```bash
infra/deploy/setup.sh teste.exemplo.pt age1...
```

```bash
infra/deploy/deploy.sh
```

O primeiro comando cria `infra/deploy/state/.env`, com uma palavra-passe aleatória. O segundo constrói as imagens, cria as tabelas e arranca. Quando terminar, o site responde no domínio indicado; o certificado HTTPS é pedido e renovado [automaticamente pelo Caddy](https://caddyserver.com/docs/automatic-https).

## 4. Carregar conteúdo

O mapa fictício, para experimentar:

```bash
infra/deploy/content.sh --demonstracao
```

Um mapa real, preparado antes no computador pessoal com `pnpm content:prepare` (ver [infra/content/README.md](../../infra/content/README.md)) e copiado para o servidor, por exemplo com `scp`:

```bash
infra/deploy/content.sh ~/centro --verificar
```

```bash
infra/deploy/content.sh ~/centro
```

Depois de carregar, apagar a pasta do servidor: contém as fotografias originais, com metadados e sem desfocagem.

## 5. Atualizar

```bash
git pull
```

```bash
infra/deploy/deploy.sh
```

Antes de alterar a base de dados, o comando faz uma cópia de segurança. O site fica indisponível durante alguns segundos.

## 6. Voltar atrás

Se a versão nova tiver problemas:

```bash
infra/deploy/rollback.sh
```

As versões anteriores ficam guardadas no servidor. **O comando não reverte a base de dados.** Se a versão nova alterou tabelas de forma incompatível, repor a cópia feita antes da atualização (ver [BACKUP.md](BACKUP.md)), perdendo o que se jogou entretanto.

## 7. Acompanhar

| O quê | Como |
|---|---|
| Saúde | `https://<domínio>/health` responde `{"status":"ok","database":"up"}` |
| Estado dos serviços | `docker compose -p origuesser ps` |
| Registos da API | `docker logs origuesser-api-1` |
| Espaço em disco | `df -h`; para apagar versões antigas, `docker image ls origuesser-api` e `docker image rm` |

Os registos não têm endereços IP nem dados pessoais, e rodam aos 50 MB por serviço.

## 8. O que falta para a versão 1.0

- **Contas:** `ACCOUNTS_ENABLED=true` exige um serviço de e-mail (`SMTP_URL` e `MAIL_FROM`), saída da API para a Internet e uma política de privacidade.
- **ALERTA (validação humana):** mesmo só com convidados, o servidor trata endereços IP e usa um *cookie* de sessão. Antes de divulgar o endereço a um público alargado, uma pessoa com competência jurídica deve validar a informação de privacidade a apresentar (SEG-04).
- Alertas automáticos (DEP-04), atualização a partir do GitHub com aprovação manual (DEP-02) e instalação como aplicação no telemóvel (DEP-01).
