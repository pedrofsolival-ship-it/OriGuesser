# Cópias de segurança e reposição

## Sumário

Cada cópia junta a base de dados e as imagens num só ficheiro, cifrado com `age`. O servidor só conhece a chave pública: consegue criar cópias, mas não as consegue abrir. Quem perder a chave privada perde o acesso a todas as cópias.

## 1. Criar a chave (uma vez, no computador pessoal)

```bash
age-keygen -o origuesser-chave.txt
```

O comando mostra a chave pública (`age1...`), que se indica ao `setup.sh`. O ficheiro `origuesser-chave.txt` é a chave privada: guardar **em dois sítios seguros**, nunca no servidor nem no repositório.

Num servidor já instalado, escrever a chave pública em `BACKUP_RECIPIENT`, no ficheiro `infra/deploy/state/.env`.

## 2. Copiar todos os dias

Para uma cópia imediata:

```bash
infra/deploy/backup.sh
```

Para a repetir todos os dias às 04:17, executar `crontab -e` e juntar esta linha, com o caminho certo:

```text
17 4 * * * /home/utilizador/OriGuesser/infra/deploy/backup.sh >> /home/utilizador/origuesser-backup.log 2>&1
```

As cópias ficam em `infra/deploy/state/backups` durante 14 dias (`BACKUP_DAYS`).

**ALERTA:** uma cópia no próprio servidor não protege da perda do servidor. Transferi-las com regularidade para outro sítio, por exemplo a partir do computador pessoal:

```bash
rsync -a utilizador@teste.exemplo.pt:OriGuesser/infra/deploy/state/backups/ origuesser-copias/
```

A cópia não inclui o `.env`. Não é preciso guardá-lo: uma instalação nova cria outro.

## 3. Repor

Repor **apaga** os dados atuais. O comando decifra e verifica a cópia antes de alterar seja o que for, e pede que se escreva o domínio para confirmar.

Copiar a chave privada para o servidor só durante a operação e executar:

```bash
infra/deploy/restore.sh infra/deploy/state/backups/origuesser-AAAAMMDDTHHMMSSZ.tar.age ~/origuesser-chave.txt
```

```bash
shred -u ~/origuesser-chave.txt
```

Num servidor novo, instalar primeiro (ver [DEPLOY.md](DEPLOY.md), pontos 2 e 3) e repor depois.

## 4. Ensaio

O script `infra/deploy/smoke-test.sh` faz uma cópia, apaga os dados, repõe-nos e joga uma ronda. Corre em cada alteração do código, na integração contínua.

| Data | Resultado | Duração da reposição | Tamanho da cópia |
|---|---|---|---|
| 2026-12-22 | Sucesso | 15 s | 712 KB (só dados de demonstração) |

A duração cresce com o volume de imagens. Convém repetir o ensaio com dados reais, num servidor à parte, antes da versão 1.0.
