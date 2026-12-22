import { describe, expect, it, vi } from 'vitest';
import { createBackgroundTasks } from './background';

describe('createBackgroundTasks', () => {
  const setup = () => {
    const log = { error: vi.fn(), warn: vi.fn() };
    return { log, tasks: createBackgroundTasks(log) };
  };

  it('waits for the running tasks, including the ones that fail', async () => {
    const { log, tasks } = setup();
    let finished = false;
    const error = new Error('x');
    tasks.run('ok', async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      finished = true;
    });
    tasks.run('broken', () => Promise.reject(error));

    await tasks.drain(5_000);

    expect(finished).toBe(true);
    expect(log.error).toHaveBeenCalledWith(
      { err: error, task: 'broken' },
      'background task failed',
    );
    expect(log.warn).not.toHaveBeenCalled();
  });

  it('gives up on a stuck task at the deadline', async () => {
    const { log, tasks } = setup();
    tasks.run('stuck', () => new Promise(() => undefined));

    await tasks.drain(20);

    expect(log.warn).toHaveBeenCalledWith({ count: 1 }, 'background tasks abandoned on shutdown');
  });
});
