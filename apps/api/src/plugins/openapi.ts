import type { FastifyInstance, FastifySchema } from 'fastify';
import { z } from 'zod';
import { version } from '../../package.json';

type JsonSchemaTarget = 'openapi-3.0';

function isZodSchema(value: unknown): value is z.ZodType {
  return value instanceof z.ZodType;
}

/**
 * Converte um esquema zod em JSON Schema compatível com OpenAPI 3.0. Usa sempre `io: 'input'`,
 * também nas respostas: nesse modo `z.object` não leva `additionalProperties: false`, o que
 * reflete a regra do ADR-0002 (esquemas de resposta tolerantes a campos desconhecidos); um
 * `z.strictObject` mantém `additionalProperties: false`.
 */
function toJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const target: JsonSchemaTarget = 'openapi-3.0';
  return z.toJSONSchema(schema, { target, io: 'input' });
}

function convertSchemaPart(value: unknown): unknown {
  return isZodSchema(value) ? toJsonSchema(value) : value;
}

/**
 * Substitui os esquemas zod de uma rota pelo JSON Schema equivalente, para o gerador de OpenAPI.
 * A validação continua a ser feita pelo zod (a normalização e a marca dos identificadores não
 * existem em JSON Schema; ver ADR-0002).
 */
export function convertRouteSchema(schema: FastifySchema): FastifySchema {
  const converted: FastifySchema & Record<string, unknown> = { ...schema };
  for (const part of ['body', 'querystring', 'params', 'headers'] as const) {
    if (part in converted) converted[part] = convertSchemaPart(converted[part]);
  }
  const response = schema.response;
  if (typeof response === 'object' && response !== null) {
    converted.response = Object.fromEntries(
      Object.entries(response).map(([status, value]) => [status, convertSchemaPart(value)]),
    );
  }
  return converted;
}

/**
 * Gera o documento OpenAPI 3.0 a partir dos esquemas zod das rotas e serve-o em `GET /docs`
 * (JSON, sem interface gráfica). Só é registado em desenvolvimento; noutros ambientes `/docs`
 * responde 404 como qualquer rota inexistente.
 *
 * Tem de ser registado antes das rotas, para o gerador as recolher. `@fastify/swagger` é uma
 * dependência de desenvolvimento, carregada aqui de forma dinâmica e só quando este plugin corre.
 */
export async function registerOpenApi(app: FastifyInstance): Promise<void> {
  const { default: swagger } = await import('@fastify/swagger');
  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'OriGuesser API',
        version,
        description: 'Documento gerado automaticamente a partir dos esquemas zod das rotas.',
      },
    },
    transform: ({ schema, url }) => ({ schema: convertRouteSchema(schema), url }),
  });
  app.get('/docs', { schema: { hide: true } }, () => app.swagger());
}
