/** Marcas aprovadas (DS-10): contorno duplo, aresta escura e halo claro, para se verem em qualquer cor do mapa. */

/** Palpite: baliza em miniatura; a ponta inferior indica o local. */
export function GuessMark({ height = 52 }: { height?: number }) {
  return (
    <svg width={(height * 40) / 52} height={height} viewBox="0 0 40 52" aria-hidden="true">
      <g transform="translate(20 28) rotate(45)">
        <rect
          x="-12.5"
          y="-12.5"
          width="25"
          height="25"
          fill="none"
          stroke="var(--og-color-map-halo)"
          strokeWidth="4"
        />
        <rect x="-11" y="-11" width="22" height="22" fill="var(--og-color-map-halo)" />
        <path d="M11 -11V11H-11Z" fill="var(--og-color-map-guess)" />
        <rect
          x="-11"
          y="-11"
          width="22"
          height="22"
          fill="none"
          stroke="var(--og-color-map-edge)"
          strokeWidth="2.5"
        />
      </g>
      <circle
        cx="20"
        cy="46"
        r="4"
        fill="var(--og-color-map-edge)"
        stroke="var(--og-color-map-halo)"
        strokeWidth="2"
      />
    </svg>
  );
}

/** Local correto: anel com um ponto no centro. */
export function TargetMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle
        cx="20"
        cy="20"
        r="14"
        fill="none"
        stroke="var(--og-color-map-edge)"
        strokeWidth="10"
      />
      <circle
        cx="20"
        cy="20"
        r="14"
        fill="none"
        stroke="var(--og-color-map-halo)"
        strokeWidth="7"
      />
      <circle
        cx="20"
        cy="20"
        r="14"
        fill="none"
        stroke="var(--og-color-map-target)"
        strokeWidth="4"
      />
      <circle
        cx="20"
        cy="20"
        r="2.5"
        fill="var(--og-color-map-target)"
        stroke="var(--og-color-map-halo)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
