import { z } from 'zod';
import { UserIdSchema } from './ids';

/** Comprimento mínimo de uma palavra-passe, em caracteres (pontos de código Unicode). */
export const PASSWORD_MIN_LENGTH = 12;
/** Comprimento máximo de uma palavra-passe; limita o trabalho do servidor em cada pedido. */
export const PASSWORD_MAX_LENGTH = 128;
/** Número mínimo de caracteres diferentes: rejeita, por exemplo, `aaaaaaaaaaaa` e `121212121212`. */
export const PASSWORD_MIN_DISTINCT_CHARACTERS = 5;
/** Comprimento máximo do nome apresentado. */
export const DISPLAY_NAME_MAX_LENGTH = 50;

/** Endereço de e-mail. Conserva a grafia; a comparação sem maiúsculas é feita pela base de dados. */
export const EmailSchema = z.email().max(254);

/**
 * Palavra-passe nova. Não exige classes de caracteres (maiúsculas, algarismos, símbolos): aceita
 * frases longas. As mensagens dos problemas nunca incluem o valor.
 */
export const NewPasswordSchema = z
  .string()
  .max(PASSWORD_MAX_LENGTH)
  .refine((value) => Array.from(value).length >= PASSWORD_MIN_LENGTH, {
    error: `Must have at least ${String(PASSWORD_MIN_LENGTH)} characters.`,
  })
  .refine((value) => new Set(value).size >= PASSWORD_MIN_DISTINCT_CHARACTERS, {
    error: `Must have at least ${String(PASSWORD_MIN_DISTINCT_CHARACTERS)} different characters.`,
  });

/** Nome apresentado aos outros jogadores: sem espaços nas pontas nem caracteres de controlo ou invisíveis. */
export const DisplayNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(DISPLAY_NAME_MAX_LENGTH)
  .refine((value) => !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value), {
    error: 'Must not contain control or invisible characters.',
  });

/** Corpo de `POST /api/auth/register`. */
export const RegisterRequestSchema = z
  .strictObject({
    email: EmailSchema,
    password: NewPasswordSchema,
    displayName: DisplayNameSchema,
  })
  .refine(({ email, password }) => password.toLowerCase() !== email.toLowerCase(), {
    path: ['password'],
    error: 'Must be different from the e-mail.',
  });
/** Corpo de `POST /api/auth/register`, já normalizado. */
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

/**
 * Resposta `202` de `POST /api/auth/register`. É igual quer o e-mail já tenha conta quer não, para
 * não revelar quem está registado.
 */
export const RegisterResponseSchema = z.object({ status: z.literal('verification_pending') });
/** Resposta de `POST /api/auth/register`. */
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;

/** Corpo de `POST /api/auth/login`. Não aplica a política de palavras-passe novas. */
export const LoginRequestSchema = z.strictObject({
  email: EmailSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
/** Corpo de `POST /api/auth/login`. */
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/** Conta com sessão iniciada, tal como a própria pessoa a vê. */
export const CurrentUserSchema = z.object({
  id: UserIdSchema,
  email: z.string(),
  displayName: z.string().nullable(),
});
/** Conta com sessão iniciada. */
export type CurrentUser = z.infer<typeof CurrentUserSchema>;

/** Resposta `200` de `POST /api/auth/login` e de `GET /api/auth/me`. */
export const CurrentUserResponseSchema = z.object({ user: CurrentUserSchema });
/** Resposta de `POST /api/auth/login` e de `GET /api/auth/me`. */
export type CurrentUserResponse = z.infer<typeof CurrentUserResponseSchema>;

/** Token recebido por e-mail: 256 bits em base64url. */
export const EmailTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** Corpo de `POST /api/auth/verify-email`: o token e a palavra-passe escolhida no registo. */
export const VerifyEmailRequestSchema = z.strictObject({
  token: EmailTokenSchema,
  password: LoginRequestSchema.shape.password,
});
/** Corpo de `POST /api/auth/verify-email`. */
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;

/** Corpo de `POST /api/auth/password-reset/request`. */
export const PasswordResetRequestSchema = z.strictObject({ email: EmailSchema });
/** Corpo de `POST /api/auth/password-reset/request`. */
export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

/** Resposta `202` de `POST /api/auth/password-reset/request`, igual exista ou não a conta. */
export const PasswordResetResponseSchema = z.object({ status: z.literal('email_requested') });
/** Resposta de `POST /api/auth/password-reset/request`. */
export type PasswordResetResponse = z.infer<typeof PasswordResetResponseSchema>;

/** Corpo de `POST /api/auth/password-reset/confirm`. */
export const PasswordResetConfirmSchema = z.strictObject({
  token: EmailTokenSchema,
  password: NewPasswordSchema,
});
/** Corpo de `POST /api/auth/password-reset/confirm`. */
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;
