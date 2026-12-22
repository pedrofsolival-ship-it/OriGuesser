import { MAX_ROUNDS, type ContentDraft } from '@origuesser/shared';
import styles from './content-tool.module.css';
import type { Missing } from './draft';
import { NumberField, TextField } from './field';
import { useToolText } from './messages';

type ChallengeDraft = ContentDraft['challenge'];

/** Caminho para usar num comando, entre plicas se tiver espaços ou outros caracteres especiais. */
export function quotePath(path: string): string {
  return /^[\w./:~-]+$/.test(path) ? path : `'${path.replaceAll("'", `'\\''`)}'`;
}

/** Terceiro passo: dados do desafio e o que falta para carregar a pasta. */
export function ChallengeStep({
  draft,
  missing,
  path,
  onChange,
}: {
  draft: ChallengeDraft;
  missing: readonly Missing[];
  path: string;
  onChange: (change: Partial<ChallengeDraft>) => void;
}) {
  const text = useToolText();
  const command = `pnpm content:import ${quotePath(path)}`;
  return (
    <div className={styles['stack']}>
      <div className={styles['form']}>
        <TextField
          label={text('challenge_title')}
          value={draft.title}
          onChange={(title) => {
            onChange({ title });
          }}
        />
        <TextField
          label={text('challenge_description')}
          optional
          value={draft.description}
          onChange={(description) => {
            onChange({ description });
          }}
        />
        <NumberField
          label={text('challenge_rounds')}
          hint={text('challenge_rounds_hint')}
          optional
          max={MAX_ROUNDS}
          value={draft.rounds}
          onChange={(rounds) => {
            onChange({ rounds });
          }}
        />
        <NumberField
          label={text('challenge_time')}
          hint={text('challenge_time_hint')}
          optional
          value={draft.timeLimitSeconds}
          onChange={(timeLimitSeconds) => {
            onChange({ timeLimitSeconds });
          }}
        />
      </div>
      {missing.length > 0 ? (
        <section aria-labelledby="missing">
          <h2 id="missing">{text('missing')}</h2>
          <ul className={styles['missing']} aria-labelledby="missing">
            {missing.map(({ key, params }) => (
              <li key={`${key}|${String(params?.['name'] ?? '')}`}>{text(key, params)}</li>
            ))}
          </ul>
        </section>
      ) : (
        <section className={styles['stack']}>
          <p>{text('missing_none')}</p>
          <p>{text('command_check')}</p>
          <pre className={styles['command']}>{`${command} --verificar`}</pre>
          <p>{text('command_load')}</p>
          <pre className={styles['command']}>{command}</pre>
        </section>
      )}
    </div>
  );
}
