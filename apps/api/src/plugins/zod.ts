import type { FastifyInstance, FastifyTypeProvider } from 'fastify';
import { z } from 'zod';

/**
 * Fornecedor de tipos do Fastify para esquemas zod: o corpo, os parâmetros e a *query* de um
 * pedido são tipados pelo resultado do `parse` (`z.output`) e a resposta pelo que o
 * *handler* pode devolver (`z.input`).
 *
 * Uso: `app.withTypeProvider<ZodTypeProvider>().get('/x', { schema: { querystring: XSchema } }, ...)`.
 */
export interface ZodTypeProvider extends FastifyTypeProvider {
  readonly validator: this['schema'] extends z.ZodType ? z.output<this['schema']> : unknown;
  readonly serializer: this['schema'] extends z.ZodType ? z.input<this['schema']> : unknown;
}

/** Parte do pedido onde a validação falhou. */
export type ValidationPart = 'body' | 'querystring' | 'params' | 'headers';

const VALIDATION_PARTS: readonly string[] = ['body', 'querystring', 'params', 'headers'];

/** Falha de validação de uma parte do pedido; o tratamento de erros converte-a em `validation_error`. */
export class RequestValidationError extends Error {
  readonly part: ValidationPart;
  readonly zodError: z.ZodError;

  constructor(part: ValidationPart, zodError: z.ZodError) {
    super(`Invalid request ${part}.`);
    this.name = 'RequestValidationError';
    this.part = part;
    this.zodError = zodError;
  }
}

function isValidationPart(value: string): value is ValidationPart {
  return VALIDATION_PARTS.includes(value);
}

/**
 * Instala a validação com zod na instância (e em todos os plugins registados depois):
 *
 * - validação de `body`, `querystring`, `params` e `headers` com os esquemas zod da rota
 *   (usar `z.strictObject` para entradas do cliente, como manda o ADR-0002; nos cabeçalhos
 *   usar `z.object`, porque o pedido traz sempre outros cabeçalhos);
 * - o valor validado (já normalizado pelo esquema) substitui o valor recebido;
 * - sem serializador estrito: as respostas são serializadas com `JSON.stringify`, sem remover
 *   campos nem converter divergências em erros 500 (ADR-0002, esquemas de resposta tolerantes).
 *   Os esquemas de resposta servem apenas de documentação (OpenAPI).
 */
export function registerZodValidation(app: FastifyInstance): void {
  app.setValidatorCompiler(({ schema, httpPart }) => {
    if (!(schema instanceof z.ZodType)) {
      throw new TypeError('Route schemas must be zod schemas.');
    }
    const part = httpPart !== undefined && isValidationPart(httpPart) ? httpPart : 'body';
    return (data) => {
      const result = schema.safeParse(data);
      return result.success
        ? { value: result.data }
        : { error: new RequestValidationError(part, result.error) };
    };
  });
  app.setSerializerCompiler(() => (data) => JSON.stringify(data));
}
