/** Espaço fino que não quebra a linha, usado nos milhares. */
const THIN_SPACE = '\u202f';
const NO_BREAK_SPACE = '\u00a0';

/** Número inteiro com espaço fino nos milhares: `4 620`. */
export function formatNumber(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, THIN_SPACE);
}

/** Distância em metros, arredondada: `38 m`. */
export function formatDistance(meters: number): string {
  return `${formatNumber(meters)}${NO_BREAK_SPACE}m`;
}

/** Duração em minutos e segundos: `01:05`. */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(whole / 60))}:${pad(whole % 60)}`;
}
