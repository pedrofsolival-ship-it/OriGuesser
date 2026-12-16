/**
 * Serializadores do pino. Objetivo: os registos nunca levam dados pessoais nem segredos.
 *
 * - `req`: só método e caminho (sem query string, cabeçalhos nem IP).
 * - `res`: só o estado HTTP.
 * - `err`: ver {@link serializeError}. As mensagens de erro do `pg` e do Drizzle podem incluir
 *   valores de colunas (por exemplo, um e-mail numa violação de unicidade) e os parâmetros da
 *   consulta; por isso registam-se apenas campos estruturais.
 *
 * O logger do Drizzle fica desligado (`logger: false` em `db/client.ts`): nunca o ativar em
 * produção, porque escreve os parâmetros de cada consulta.
 */

/** Remove a *query string* do URL: pode conter dados sensíveis (por exemplo, o token de uma ligação mágica). */
export function pathOnly(url: string): string {
  const queryStart = url.indexOf('?');
  return queryStart === -1 ? url : url.slice(0, queryStart);
}

/** Serializador de `req`: método e caminho. */
export function serializeRequest(request: {
  method?: string;
  url?: string;
}): Record<string, string> {
  return {
    ...(request.method === undefined ? {} : { method: request.method }),
    ...(request.url === undefined ? {} : { url: pathOnly(request.url) }),
  };
}

/** Serializador de `res`: estado HTTP. */
export function serializeResponse(reply: { statusCode?: number }): Record<string, number> {
  return reply.statusCode === undefined ? {} : { statusCode: reply.statusCode };
}

/** Profundidade máxima de causas (`cause`) registadas. */
const MAX_CAUSE_DEPTH = 3;

/** Campos estruturais de um erro do PostgreSQL (`pg`) que são seguros: nunca `detail`, `where`, `hint` nem `internalQuery`. */
const PG_SAFE_FIELDS = [
  'severity',
  'code',
  'constraint',
  'table',
  'column',
  'schema',
  'routine',
] as const;

/** Campos de erros de sistema (por exemplo `ECONNREFUSED`): endereço e porta não são dados pessoais. */
const SYSTEM_SAFE_FIELDS = ['code', 'errno', 'syscall', 'address', 'port'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickDefined(
  source: Record<string, unknown>,
  fields: readonly string[],
): Record<string, unknown> {
  const picked: Record<string, unknown> = {};
  for (const field of fields) {
    const value = source[field];
    if (typeof value === 'string' || typeof value === 'number') picked[field] = value;
  }
  return picked;
}

/** Só as linhas de chamada (`at ...`) da *stack trace*: a primeira linha repete a mensagem do erro. */
function stackFrames(stack: unknown): string | undefined {
  if (typeof stack !== 'string') return undefined;
  const frames = stack.split('\n').filter((line) => /^\s+at /.test(line));
  return frames.length > 0 ? frames.join('\n') : undefined;
}

function typeName(error: Record<string, unknown>): string {
  const constructor_ = (error as { constructor?: { name?: unknown } }).constructor;
  if (typeof constructor_?.name === 'string' && constructor_.name !== 'Object')
    return constructor_.name;
  return typeof error['name'] === 'string' ? error['name'] : 'Error';
}

/** Erro do PostgreSQL: traz `severity` e um `code` SQLSTATE de 5 caracteres. */
function isPgError(error: Record<string, unknown>): boolean {
  return typeof error['severity'] === 'string' && typeof error['code'] === 'string';
}

function serializeWith(
  error: unknown,
  depth: number,
  underQuery: boolean,
): Record<string, unknown> {
  if (!isRecord(error)) return { type: 'NonError' };
  const result: Record<string, unknown> = { type: typeName(error) };

  if (isPgError(error)) {
    // Sem `message`: pode conter valores (por exemplo `invalid input syntax for type uuid: "..."`).
    Object.assign(result, pickDefined(error, PG_SAFE_FIELDS));
  } else if (typeof error['query'] === 'string' && 'params' in error) {
    // DrizzleQueryError: o SQL tem marcadores ($1, $2...); os parâmetros (valores) nunca se registam.
    result['query'] = error['query'];
  } else {
    // Erro de sistema ou aplicacional: a mensagem é registada (não vem de dados do utilizador),
    // exceto como causa de uma consulta, onde só ficam os campos estruturais.
    if (!underQuery && typeof error['message'] === 'string') result['message'] = error['message'];
    Object.assign(result, pickDefined(error, SYSTEM_SAFE_FIELDS));
  }

  const frames = stackFrames(error['stack']);
  if (frames !== undefined) result['stack'] = frames;

  const cause = error['cause'];
  if (cause !== undefined && depth < MAX_CAUSE_DEPTH) {
    result['cause'] = serializeWith(cause, depth + 1, underQuery || 'query' in error);
  }
  return result;
}

/**
 * Serializador de `err`: tipo, campos estruturais, *stack trace* (sem a primeira linha, que repete
 * a mensagem) e `cause`, recursivamente.
 *
 * - `DrizzleQueryError`: só `type`, `query` (SQL com marcadores), a *stack* sem a primeira linha
 *   e, da causa, `code`, `constraint`, `table`, `column`, `routine`.
 * - Erros do `pg`: sem `message`, `detail`, `where`, `hint` nem `internalQuery`.
 * - Outros erros: `type`, `message`, `stack`.
 */
export function serializeError(error: unknown): Record<string, unknown> {
  return serializeWith(error, 0, false);
}

/**
 * Caminhos removidos pelo pino como último recurso, caso um erro chegue aos registos sem passar
 * por {@link serializeError} (por exemplo, dentro de outro objeto).
 */
export const LOG_REDACT_PATHS = [
  'params',
  'detail',
  'where',
  'hint',
  'internalQuery',
  '*.params',
  '*.detail',
  '*.where',
  '*.hint',
  '*.internalQuery',
  '*.*.params',
  '*.*.detail',
  '*.*.where',
  '*.*.hint',
  '*.*.internalQuery',
] as const;
