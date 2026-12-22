import { randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

/**
 * Parâmetros do argon2id, fixados aqui para não mudarem com a versão da biblioteca. O algoritmo por
 * omissão da biblioteca é o argon2id (o teste confirma-o). Cada hash guarda os seus parâmetros,
 * por isso aumentá-los não invalida os hashes existentes.
 */
const ARGON2_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

/** A mesma palavra-passe pode chegar com acentos compostos ou decompostos, conforme o teclado. */
function normalize(password: string): string {
  return password.normalize('NFKC');
}

/** Calcula o hash argon2id (formato PHC) de uma palavra-passe. */
export function hashPassword(password: string): Promise<string> {
  return hash(normalize(password), ARGON2_OPTIONS);
}

let decoyHash: Promise<string> | undefined;

/**
 * Verifica uma palavra-passe. Sem hash (conta inexistente ou sem palavra-passe) faz o mesmo
 * trabalho contra um hash fictício e devolve `false`: o tempo de resposta não revela se a conta existe.
 */
export async function verifyPassword(
  passwordHash: string | null | undefined,
  password: string,
): Promise<boolean> {
  decoyHash ??= hashPassword(randomBytes(32).toString('base64url')).catch((error: unknown) => {
    // Uma falha passageira (por exemplo, falta de memória) não pode impedir todos os logins seguintes.
    decoyHash = undefined;
    throw error;
  });
  // Espera sempre pelo hash fictício, para o primeiro pedido não ser diferente dos seguintes.
  const decoy = await decoyHash;
  const matches = await verify(passwordHash ?? decoy, normalize(password));
  return matches && typeof passwordHash === 'string';
}
