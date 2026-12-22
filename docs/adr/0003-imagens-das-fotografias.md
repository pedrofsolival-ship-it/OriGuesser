# ADR-0003: Tratamento das fotografias e dos mapas

- **Estado:** proposto (tarefas MAP-03, FOT-03 e FOT-04, a aguardar revisão)
- **Data:** 2026-12-22
- **Âmbito:** `apps/api/src/infra/images.ts`, `apps/api/src/modules/{photos,maps}`

## Contexto

As fotografias trazem coordenadas nos metadados, que revelariam a resposta, e podem mostrar rostos e matrículas, que têm de ser desfocados de forma irreversível antes de qualquer publicação (P13).

## Decisão

1. **O original nunca é publicado.** Fica em privado, com uma chave aleatória. Só sai do servidor uma imagem gerada de novo, em WebP, com 1920 píxeis no lado maior.
2. **Sem metadados.** A imagem publicada não leva EXIF, XMP, IPTC nem perfil de cor.
3. **Desfocagem por destruição.** Cada retângulo é reduzido a uma grelha de 3 por 3 cores, no máximo, e ampliado de novo. Uma desfocagem gaussiana ou uma pixelização fina guardam informação suficiente para testar matrículas por tentativas; nove cores não chegam.
4. **Alterar a desfocagem gera uma imagem nova**, com outra chave, e apaga a anterior.
5. **O tipo do ficheiro reconhece-se pelo conteúdo**, antes de abrir a imagem. Aceitam-se JPEG e PNG.
6. **Mapas:** WebP sem perdas, até 4096 píxeis no lado maior e 2 MB. Acima disso passa a ter perdas e, se for preciso, encolhe. As proporções mantêm-se, por isso os cantos georreferenciados continuam válidos.

## Consequências

- Uma região pequena desfoca-se por completo, mas convém que o retângulo cubra toda a matrícula ou todo o rosto: o que ficar de fora não é alterado.
- O navegador de quem já tinha a imagem anterior pode mostrá-la até uma hora, que é a duração da cache privada.
- O HEIC (formato por omissão do iPhone) não é aceite: a versão distribuída da biblioteca `sharp` só abre a variante AVIF (verificado na 0.35.6). É preciso converter antes para JPEG. A solução definitiva fica para a FOT-01.
- Há um só tamanho por fotografia. A FOT-03 previa vários, com AVIF: fica para a otimização de desempenho (SEG-05), com medições em telemóvel.
- Dependências novas: `sharp` (Apache-2.0), `exifr` (MIT) e `proj4` (MIT).
