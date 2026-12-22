import { UserIdSchema, type CurrentUserResponse } from '@origuesser/shared';
import type { UserRow } from './sessions';

/** Representação da própria conta nas respostas da API. */
export function toCurrentUser(user: UserRow): CurrentUserResponse {
  return {
    user: {
      id: UserIdSchema.parse(user.id),
      // Só uma conta anonimizada não tem e-mail, e essa nunca tem sessão.
      email: user.email ?? '',
      displayName: user.displayName,
    },
  };
}
