/** Endereço de uma imagem da demonstração (`public/demo/`, gerada por `demo/generate.mjs`). */
export function demoAsset(name: string): string {
  return `${import.meta.env.BASE_URL}demo/${name}`;
}
