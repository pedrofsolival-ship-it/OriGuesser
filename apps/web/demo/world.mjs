/**
 * Terreno fictício da demonstração, em metros (x para leste, y para norte).
 * O mapa e as imagens de rua são gerados a partir destes mesmos dados, por isso correspondem entre si.
 */
export const SIZE = { width: 400, height: 300 };

export const TITLE = 'Demonstração · Campus fictício';
export const DESCRIPTION = 'Local e imagens gerados por computador.';

/** Canto sudoeste do terreno, em WGS84: um ponto no meio do Atlântico. */
export const ORIGIN = { lat: 38, lng: -40 };

const rect = (x1, y1, x2, y2) => [
  [x1, y1],
  [x2, y1],
  [x2, y2],
  [x1, y2],
];
const circle = (x, y, r, n) =>
  Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * (i + 0.5)) / n;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });

/** Volumes: edifícios (não se atravessam), muros e sebes. `h` em metros. */
export const volumes = [
  {
    kind: 'building',
    h: 11,
    color: [214, 196, 164],
    poly: [
      [30, 130],
      [110, 130],
      [110, 150],
      [55, 150],
      [55, 210],
      [30, 210],
    ],
  },
  {
    kind: 'building',
    h: 14,
    color: [196, 108, 84],
    poly: [
      [130, 135],
      [180, 135],
      [190, 205],
      [140, 205],
    ],
  },
  {
    kind: 'building',
    h: 9,
    color: [232, 228, 216],
    poly: [
      [220, 135],
      [320, 135],
      [320, 230],
      [305, 230],
      [305, 150],
      [235, 150],
      [235, 230],
      [220, 230],
    ],
  },
  { kind: 'building', h: 8, color: [190, 176, 150], poly: rect(170, 25, 275, 50) },
  { kind: 'building', h: 12, color: [150, 160, 172], poly: rect(175, 72, 205, 106) },
  { kind: 'building', h: 24, color: [226, 206, 170], poly: circle(245, 88, 13, 12) },
  { kind: 'building', h: 10, color: [176, 96, 78], poly: rect(342, 120, 385, 200) },
  { kind: 'building', h: 13, color: [222, 214, 196], poly: rect(140, 240, 240, 262) },
  {
    kind: 'building',
    h: 7,
    color: [168, 178, 160],
    poly: [
      [265, 250],
      [328, 245],
      [331, 275],
      [268, 280],
    ],
  },
  { kind: 'building', h: 16, color: [206, 180, 140], poly: rect(346, 226, 390, 285) },
  { kind: 'building', h: 3.4, color: [120, 78, 56], poly: circle(122, 88, 5, 8) },
  { kind: 'wall', h: 1.3, color: [176, 168, 152], poly: rect(292, 95, 390, 95.7) },
  { kind: 'wall', h: 1.3, color: [176, 168, 152], poly: rect(292, 12, 292.7, 95) },
  { kind: 'hedge', h: 1.5, color: [62, 104, 48], poly: rect(20, 112, 96, 114) },
  { kind: 'hedge', h: 1.5, color: [62, 104, 48], poly: rect(151, 20, 153, 84) },
  { kind: 'wall', h: 0.55, color: [198, 190, 176], poly: circle(208, 121, 6, 16), water: true },
];

/** Superfícies, da mais baixa para a mais alta; o que não está coberto é pavimento. */
export const surfaces = [
  { kind: 'grass', poly: rect(20, 14, 150, 112) },
  { kind: 'grass', poly: rect(240, 155, 300, 212) },
  { kind: 'grass', poly: rect(10, 232, 122, 290) },
  { kind: 'grass', poly: rect(298, 18, 388, 90) },
  {
    kind: 'path',
    poly: [
      [20, 34],
      [150, 82],
      [150, 86],
      [20, 38],
    ],
  },
  { kind: 'path', poly: rect(112, 14, 116, 112) },
  { kind: 'path', poly: rect(268, 150, 272, 212) },
  {
    kind: 'path',
    poly: [
      [10, 258],
      [122, 250],
      [122, 254],
      [10, 262],
    ],
  },
  { kind: 'water', poly: circle(72, 80, 14, 24) },
];

/** Árvores isoladas: x, y, raio da copa. */
export const trees = [
  [34, 24, 4],
  [48, 22, 3.5],
  [66, 30, 4.5],
  [88, 26, 4],
  [100, 40, 3.5],
  [30, 56, 4],
  [44, 68, 3.5],
  [40, 96, 4.5],
  [60, 104, 3.5],
  [92, 98, 4],
  [100, 74, 3.5],
  [132, 30, 4],
  [138, 52, 4],
  [140, 102, 3.5],
  [128, 66, 3],
  [250, 168, 3.5],
  [290, 168, 3.5],
  [250, 198, 3.5],
  [290, 198, 3.5],
  [20, 240, 4],
  [40, 246, 3.5],
  [62, 242, 4],
  [86, 240, 4],
  [108, 240, 3.5],
  [30, 278, 4.5],
  [58, 274, 4],
  [82, 282, 4],
  [104, 270, 4],
  [150, 222, 3],
  [170, 222, 3],
  [190, 222, 3],
  [210, 222, 3],
  [330, 104, 3],
  [350, 104, 3],
  [370, 104, 3],
  [222, 66, 3],
  [268, 66, 3],
  [286, 116, 3],
];

/** Locais das rondas: posição, direção do olhar (graus, 0 = norte, sentido horário). */
export const cameras = [
  { id: 1, x: 122, y: 60, heading: 296 },
  { id: 2, x: 270, y: 224, heading: 188 },
  { id: 3, x: 194, y: 129, heading: 128 },
  { id: 4, x: 121, y: 226, heading: 176 },
  { id: 5, x: 334, y: 210, heading: 318 },
];
