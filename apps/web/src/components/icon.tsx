/** Ícones do quadro de design: traço de 2 px numa grelha de 24 px, com a cor do texto. */
const PATHS = {
  close: 'M6 6l12 12M18 6L6 18',
  clock: 'M4 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M12 9v4l2 2M9 2h6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
} as const;

export type IconName = keyof typeof PATHS;

/** Ícone decorativo: o botão ou o texto que o acompanha é que tem o nome acessível. */
export function Icon({ name, size = 24 }: { name: IconName; size?: 20 | 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
