import type { FastifyInstance } from 'fastify';
import { ApiHttpError } from '../errors';

const SAFE_METHODS: readonly string[] = ['GET', 'HEAD', 'OPTIONS'];

/**
 * Proteção CSRF: um pedido que altera estado só é aceite se o cabeçalho `Origin` for exatamente a
 * origem da aplicação web. Os navegadores enviam-no sempre nestes métodos e uma página não o
 * consegue falsificar. A falta do cabeçalho também é recusada; clientes fora do navegador têm de o enviar.
 *
 * Complementa o `SameSite=Lax` do cookie, que não protege contra outros subdomínios do mesmo site.
 * Aplica-se a todas as rotas registadas depois, por isso os módulos não a podem esquecer.
 * As rotas `GET` nunca devem alterar estado.
 */
export function registerCsrfProtection(app: FastifyInstance, appOrigin: string): void {
  app.addHook('onRequest', (request, _reply, done) => {
    if (SAFE_METHODS.includes(request.method) || request.headers.origin === appOrigin) {
      done();
      return;
    }
    done(new ApiHttpError('forbidden', 'Request origin is not allowed.'));
  });
}
