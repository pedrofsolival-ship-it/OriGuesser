import nodemailer from 'nodemailer';
import type { AppConfig } from '../../config';
import { renderMail, type MailTemplate, type MailTemplates } from './templates';

export { renderMail } from './templates';
export type { MailContent, MailTemplate, MailTemplates } from './templates';

/** Envio de e-mails. Os módulos dependem desta interface e não do fornecedor. */
export interface Mailer {
  /** Envia um e-mail; rejeita se o servidor não o aceitar. */
  send<T extends MailTemplate>(template: T, to: string, data: MailTemplates[T]): Promise<void>;
  /** Fecha as ligações. */
  close(): void;
}

/**
 * Falha no envio. A resposta do servidor SMTP costuma repetir o endereço do destinatário, por isso o erro
 * original não é guardado: só os códigos, que podem ir para os registos.
 */
export class MailDeliveryError extends Error {
  constructor(cause: unknown) {
    const { code, responseCode } = (cause ?? {}) as { code?: unknown; responseCode?: unknown };
    const details = [code, responseCode].filter(
      (value) => typeof value === 'number' || (typeof value === 'string' && /^\w+$/.test(value)),
    );
    super(`Mail delivery failed (${details.join(', ') || 'unknown reason'}).`);
    this.name = 'MailDeliveryError';
  }
}

/** Prazo de cada fase da comunicação com o servidor SMTP, em milissegundos. */
const SMTP_TIMEOUT_MS = 5_000;

/** Correio de uma instalação sem servidor de e-mail: qualquer envio falha e fica nos registos. */
export function createDisabledMailer(): Mailer {
  return {
    send: () => Promise.reject(new Error('E-mail is not configured.')),
    close: () => undefined,
  };
}

/** Cria o envio por SMTP. Em produção exige TLS (`smtps:` ou `STARTTLS`). */
export function createSmtpMailer(
  config: Pick<AppConfig, 'nodeEnv'> & { readonly smtpUrl: string; readonly mailFrom: string },
): Mailer {
  const url = new URL(config.smtpUrl);
  const secure = url.protocol === 'smtps:';
  const transport = nodemailer.createTransport({
    host: url.hostname.replace(/^\[|\]$/g, ''),
    port: url.port === '' ? (secure ? 465 : 587) : Number(url.port),
    secure,
    requireTLS: !secure && config.nodeEnv === 'production',
    ...(url.username === ''
      ? {}
      : {
          auth: {
            user: decodeURIComponent(url.username),
            pass: decodeURIComponent(url.password),
          },
        }),
    connectionTimeout: SMTP_TIMEOUT_MS,
    greetingTimeout: SMTP_TIMEOUT_MS,
    socketTimeout: SMTP_TIMEOUT_MS,
    // Os modelos são texto; isto impede que algum dado faça ler ficheiros ou endereços.
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  return {
    async send(template, to, data) {
      const message = {
        from: config.mailFrom,
        // Como objeto, o endereço não é interpretado como uma lista de destinatários.
        to: { name: '', address: to },
        ...renderMail(template, data),
      };
      try {
        await transport.sendMail(message);
      } catch (error) {
        throw new MailDeliveryError(error);
      }
    },
    close() {
      transport.close();
    },
  };
}
