import type { FastifyBaseLogger } from 'fastify';

/** Trabalho que continua depois de a resposta ter sido enviada. */
export interface BackgroundTasks {
  /** Inicia uma tarefa sem esperar por ela. Uma falha fica nos registos, com o nome da tarefa. */
  run(name: string, task: () => Promise<void>): void;
  /** Espera pelas tarefas em curso. Chamado ao encerrar, antes de fechar a base de dados. */
  drain(): Promise<void>;
}

/**
 * Cria um executor em memória. Uma tarefa perde-se se o processo terminar à força: só serve para
 * trabalho que a pessoa pode voltar a pedir, como o envio de um e-mail.
 */
export function createBackgroundTasks(log: Pick<FastifyBaseLogger, 'error'>): BackgroundTasks {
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
    async drain() {
      while (pending.size > 0) await Promise.all(pending);
    },
  };
}
