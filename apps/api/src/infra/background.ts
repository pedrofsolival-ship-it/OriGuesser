import type { FastifyBaseLogger } from 'fastify';

/** Trabalho que continua depois de a resposta ter sido enviada. */
export interface BackgroundTasks {
  /** Inicia uma tarefa sem esperar por ela. Uma falha fica nos registos, com o nome da tarefa. */
  run(name: string, task: () => Promise<void>): void;
  /**
   * Espera pelas tarefas em curso, no máximo `timeoutMs`; as restantes são abandonadas. Chamado ao
   * encerrar, antes de fechar a base de dados.
   */
  drain(timeoutMs: number): Promise<void>;
}

/**
 * Cria um executor em memória. Uma tarefa perde-se se o processo terminar à força: só serve para
 * trabalho que a pessoa pode voltar a pedir, como o envio de um e-mail.
 */
export function createBackgroundTasks(
  log: Pick<FastifyBaseLogger, 'error' | 'warn'>,
): BackgroundTasks {
  const pending = new Set<Promise<void>>();
  return {
    run(name, task) {
      const running = Promise.resolve()
        .then(task)
        .catch((error: unknown) => {
          log.error({ err: error, task: name }, 'background task failed');
        })
        .finally(() => pending.delete(running));
      pending.add(running);
    },
    async drain(timeoutMs) {
      let timer: NodeJS.Timeout | undefined;
      const deadline = new Promise<true>((resolve) => {
        timer = setTimeout(() => {
          resolve(true);
        }, timeoutMs);
      });
      while (pending.size > 0) {
        if ((await Promise.race([Promise.all(pending), deadline])) === true) {
          log.warn({ count: pending.size }, 'background tasks abandoned on shutdown');
          break;
        }
      }
      clearTimeout(timer);
    },
  };
}
