import { useId, type ComponentProps, type ReactNode } from 'react';
import { useToolText } from './messages';
import styles from './content-tool.module.css';

interface FieldProps {
  readonly label: string;
  readonly hint?: string;
  readonly optional?: boolean;
  readonly children: (props: { id: string; 'aria-describedby': string | undefined }) => ReactNode;
}

/** Campo com etiqueta e explicação. */
export function Field({ label, hint, optional = false, children }: FieldProps) {
  const text = useToolText();
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={styles['field']}>
      <label htmlFor={id}>
        {label} {optional && <span className={styles['muted']}>{text('optional')}</span>}
      </label>
      {children({ id, 'aria-describedby': hint === undefined ? undefined : hintId })}
      {hint !== undefined && (
        <p id={hintId} className={styles['muted']}>
          {hint}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = Pick<FieldProps, 'label' | 'hint' | 'optional'> & {
  readonly value: string | undefined;
  readonly onChange: (value: string | undefined) => void;
};

/** Campo de texto; vazio conta como não preenchido. */
export function TextField({ value, onChange, ...field }: TextFieldProps) {
  return (
    <Field {...field}>
      {(props) => (
        <input
          {...props}
          type="text"
          value={value ?? ''}
          onChange={(event) => {
            onChange(event.target.value === '' ? undefined : event.target.value);
          }}
        />
      )}
    </Field>
  );
}

type NumberFieldProps = Pick<FieldProps, 'label' | 'hint' | 'optional'> & {
  readonly value: number | undefined;
  readonly max?: number;
  readonly onChange: (value: number | undefined) => void;
};

/** Campo de número inteiro positivo; o que não o for conta como não preenchido. */
export function NumberField({ value, max, onChange, ...field }: NumberFieldProps) {
  return (
    <Field {...field}>
      {(props) => (
        <input
          {...props}
          type="text"
          inputMode="numeric"
          value={value ?? ''}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, 9);
            const number = Number(digits);
            onChange(number > 0 ? Math.min(number, max ?? number) : undefined);
          }}
        />
      )}
    </Field>
  );
}

type SelectProps = Pick<FieldProps, 'label' | 'hint' | 'optional'> &
  Pick<ComponentProps<'select'>, 'value' | 'children'> & {
    readonly onChange: (value: string) => void;
  };

/** Lista de escolha. */
export function SelectField({ value, children, onChange, ...field }: SelectProps) {
  return (
    <Field {...field}>
      {(props) => (
        <select
          {...props}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
          }}
        >
          {children}
        </select>
      )}
    </Field>
  );
}
