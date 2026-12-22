/**
 * E-mails da aplicação, em português europeu e só com texto simples (sem design, até à sua aprovação).
 *
 * Nunca incluem texto escrito por quem fez o pedido (por exemplo, o nome escolhido no registo): de outro
 * modo serviriam para enviar mensagens arbitrárias a terceiros em nome da aplicação.
 */
export interface MailTemplates {
  /** Confirmação do e-mail de uma conta nova. */
  verify_email: { readonly url: string; readonly validHours: number };
  /** Alguém tentou registar um e-mail que já tem conta confirmada. */
  account_exists: { readonly loginUrl: string; readonly resetUrl: string };
  /** Pedido de recuperação da palavra-passe. */
  password_reset: { readonly url: string; readonly validMinutes: number };
  /** Aviso de que a palavra-passe foi alterada. */
  password_changed: { readonly resetUrl: string };
}

/** Nome de um modelo de e-mail. */
export type MailTemplate = keyof MailTemplates;

/** Conteúdo de um e-mail. */
export interface MailContent {
  readonly subject: string;
  readonly text: string;
}

const SIGNATURE = 'OriGuesser';

function compose(subject: string, paragraphs: readonly string[]): MailContent {
  return { subject, text: `${['Olá,', ...paragraphs, SIGNATURE].join('\n\n')}\n` };
}

const RENDERERS: { readonly [T in MailTemplate]: (data: MailTemplates[T]) => MailContent } = {
  verify_email: ({ url, validHours }) =>
    compose('Confirme o seu e-mail', [
      'Recebemos um pedido para criar uma conta no OriGuesser com este e-mail. Para a ativar, abra a ligação seguinte e introduza a palavra-passe que escolheu:',
      url,
      `A ligação é válida durante ${String(validHours)} horas.`,
      'Se não fez este pedido, ignore esta mensagem: sem a confirmação, ninguém pode usar a conta.',
    ]),
  account_exists: ({ loginUrl, resetUrl }) =>
    compose('Já tem uma conta', [
      'Recebemos um pedido para criar uma conta no OriGuesser com este e-mail, mas ele já tem uma. Pode entrar aqui:',
      loginUrl,
      'Se não se lembra da palavra-passe, pode definir outra:',
      resetUrl,
      'Se não fez este pedido, ignore esta mensagem. A sua conta não foi alterada.',
    ]),
  password_reset: ({ url, validMinutes }) =>
    compose('Defina uma nova palavra-passe', [
      'Recebemos um pedido para alterar a palavra-passe da sua conta no OriGuesser. Para definir uma nova, abra a ligação seguinte:',
      url,
      `A ligação é válida durante ${String(validMinutes)} minutos e só pode ser usada uma vez.`,
      'Se não fez este pedido, ignore esta mensagem. A sua palavra-passe não foi alterada.',
    ]),
  password_changed: ({ resetUrl }) =>
    compose('A sua palavra-passe foi alterada', [
      'A palavra-passe da sua conta no OriGuesser acabou de ser alterada e todas as sessões foram terminadas.',
      'Se não fez esta alteração, defina já uma nova palavra-passe:',
      resetUrl,
    ]),
};

/** Produz o assunto e o texto de um e-mail. */
export function renderMail<T extends MailTemplate>(
  template: T,
  data: MailTemplates[T],
): MailContent {
  return RENDERERS[template](data);
}
