# Carregar um mapa e fotografias

## Sumário

Enquanto não há contas de administração, quem gere a instalação carrega um mapa, as fotografias e um desafio com um comando. O servidor lê a posição das fotografias, desfoca as zonas indicadas e remove todos os metadados.

## Preparar com o navegador

É a forma recomendada. Copiar o mapa e as fotografias para uma pasta em `conteudo/` e executar:

```bash
pnpm content:prepare conteudo/centro
```

Abrir o endereço indicado (`http://127.0.0.1:5174`). Os três passos permitem posicionar o mapa, desfocar e localizar as fotografias, e descrever o desafio. O botão «Guardar» escreve o `conteudo.json` na pasta, e pode guardar-se a meio para continuar depois. No fim, a página mostra os comandos para carregar.

- A ferramenta só responde neste computador e só escreve o `conteudo.json`.
- O mapa de ruas vem do OpenStreetMap, por isso precisa de ligação à Internet. O serviço recebe a zona consultada, mas nunca o mapa nem as fotografias.
- Para alinhar uma imagem sem georreferenciação, marcar pelo menos quatro pontos: com três, o erro é sempre zero e não prova nada.

As secções seguintes descrevem o ficheiro, para quem o preferir escrever à mão.

## Preparar a pasta

Criar uma pasta em `conteudo/`, na raiz do repositório (o Git ignora-a, para não publicar mapas nem fotografias por engano), com estes ficheiros:

| Ficheiro | Conteúdo |
|---|---|
| `conteudo.json` | Descrição do mapa, das fotografias e do desafio |
| Mapa | Imagem PNG, JPEG ou TIFF, GeoTIFF ou KMZ, até 100 milhões de píxeis |
| *World file* (se existir) | `.pgw`, `.jgw` ou `.tfw`, exportado com a imagem |
| Fotografias | JPEG ou PNG. O formato HEIC (iPhone) não é aceite: converter primeiro para JPEG |

Exemplo de `conteudo.json`:

```json
{
  "map": {
    "name": "Centro histórico",
    "scale": 4000,
    "attribution": "Clube X, 2026, usado com autorização",
    "image": "mapa.png",
    "georeference": { "type": "world_file", "file": "mapa.pgw", "epsg": 5016 }
  },
  "photos": [
    { "file": "foto-1.jpg", "blur": [] },
    {
      "file": "foto-2.jpg",
      "position": { "lat": 32.6496, "lng": -16.9241 },
      "blur": [{ "x": 0.4, "y": 0.55, "width": 0.05, "height": 0.08 }]
    }
  ],
  "challenge": { "title": "Centro histórico", "rounds": 2, "timeLimitSeconds": 120 }
}
```

## Regras

- **Posição:** usa-se o GPS da fotografia. O campo `position` substitui-o e é obrigatório quando não há GPS. O GPS de um telemóvel pode falhar vários metros entre edifícios: convém confirmar a posição no mapa.
- **Desfocagem:** `blur` é obrigatório em todas as fotografias, mesmo vazio, porque declara que se procuraram rostos e matrículas. Cada retângulo mede-se em frações da imagem direita, de 0 a 1, a partir do canto superior esquerdo.
- **Autoria:** `attribution` é obrigatória e aparece no resumo da partida.
- **Desafio:** fica público. `rounds` e `timeLimitSeconds` são opcionais; por omissão há no máximo 5 rondas, sem limite de tempo.

## Georreferenciação

O campo `georeference` depende do formato do mapa:

| Formato | `georeference` |
|---|---|
| KMZ | `{ "type": "kmz" }` |
| GeoTIFF | `{ "type": "geotiff" }`; juntar `"epsg"` só se o ficheiro não indicar o seu sistema |
| Imagem com *world file* | `{ "type": "world_file", "file": "mapa.pgw", "epsg": 5016 }` |
| Imagem simples | `{ "type": "control_points", "points": [...] }` (ver abaixo) |

O KMZ é o mais simples: traz a imagem e a posição num só ficheiro. Se vier dividido em mosaicos, como os do OpenOrienteering Mapper, são juntos numa só imagem. O GeoTIFF tem melhor qualidade de imagem.

Com GeoTIFF e *world file*, aceitam-se estes sistemas de coordenadas:

| Código | Sistema |
|---|---|
| 3763 | ETRS89 / Portugal TM06 (continente) |
| 5014 | PTRA08 / UTM 25N (Açores, grupo ocidental) |
| 5015 | PTRA08 / UTM 26N (Açores, grupos central e oriental) |
| 5016 | PTRA08 / UTM 28N (Madeira) |
| 32628 e 32629 | WGS 84 / UTM 28N e 29N |
| 3857 | WGS 84 / Pseudo-Mercator |
| 4326 e 4258 | WGS 84 e ETRS89, em graus |

Os sistemas portugueses antigos (como o Datum Lisboa, o Datum 73 ou o Porto Santo) não são aceites, porque exigem uma mudança de datum.

Numa imagem simples, indicar pelo menos três pontos, bem afastados entre si, visíveis no mapa e com coordenadas conhecidas. O píxel conta-se a partir do canto superior esquerdo da imagem:

```json
{
  "type": "control_points",
  "points": [
    { "pixel": { "x": 120, "y": 80 }, "latLng": { "lat": 32.6531, "lng": -16.9272 } },
    { "pixel": { "x": 2900, "y": 95 }, "latLng": { "lat": 32.6529, "lng": -16.9154 } },
    { "pixel": { "x": 1500, "y": 1950 }, "latLng": { "lat": 32.6462, "lng": -16.9211 } }
  ]
}
```

O carregamento é recusado se os pontos discordarem entre si mais de 5 m.

## Carregar

Verificar primeiro, sem gravar nada:

```bash
pnpm content:import conteudo/centro --verificar
```

Carregar:

```bash
pnpm content:import conteudo/centro
```

Se algo falhar, nada fica gravado e a mensagem indica o ficheiro com o problema. O mesmo nome de mapa não pode ser carregado duas vezes.
