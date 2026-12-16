import type { FastifyBaseLogger } from 'fastify';

/** O mínimo que o encerramento precisa da aplicação (a instância do Fastify cumpre-o). */
export interface Closable {
  close(): Promise<undefined>;
  readonly log: FastifyBaseLogger;
}

/**
 * Encerra a aplicação com um prazo máximo. Se `app.close()` não terminar dentro de `timeoutMs`
 * (por exemplo, um pedido preso ou uma base de dados que não responde ao `pool.end()`), regista o
 * facto e termina o processo com `exit(1)`. O temporizador é `unref`, por isso nunca mantém o
 * processo vivo por si só.
 *
 * @param app Aplicação a encerrar.
 * @param timeoutMs Prazo máximo, em milissegundos.
 * @param exit Termina o processo; por omissão `process.exit`. Injetável para os testes.
 * @returns O código de saída desejado: `0` se encerrou bem, `1` se falhou.
 */
export async function shutdown(
  app: Closable,
  timeoutMs: number,
  exit: (code: number) => void = (code) => process.exit(code),
): Promise<number> {
  const timer = setTimeout(() => {
    app.log.error({ timeoutMs }, 'shutdown timed out, forcing exit');
    exit(1);
  }, timeoutMs);
  timer.unref();
  try {
    await app.close();
    return 0;
  } catch (error) {
    app.log.error({ err: error }, 'error while shutting down');
    return 1;
  } finally {
    clearTimeout(timer);
  }
}
