import { describe, expect, it, vi } from 'vitest';
import { defineFactory, definePersistedFactory } from './factories';
import type { TestDatabase } from './database';

interface Place {
  name: string;
  score: number;
}

describe('defineFactory', () => {
  const makeFactory = () =>
    defineFactory<Place>(({ sequence }) => ({ name: `Place ${String(sequence)}`, score: 0 }));

  it('builds objects with unique, increasing sequence numbers', () => {
    const factory = makeFactory();

    expect(factory.build()).toEqual({ name: 'Place 1', score: 0 });
    expect(factory.build()).toEqual({ name: 'Place 2', score: 0 });
  });

  it('lets overrides replace the defaults without consuming a different sequence', () => {
    const factory = makeFactory();

    expect(factory.build({ score: 10 })).toEqual({ name: 'Place 1', score: 10 });
    expect(factory.build({ name: 'Fixed' })).toEqual({ name: 'Fixed', score: 0 });
  });

  it('builds lists and resets the sequence', () => {
    const factory = makeFactory();

    expect(factory.buildList(3, { score: 1 }).map((place) => place.name)).toEqual([
      'Place 1',
      'Place 2',
      'Place 3',
    ]);
    factory.reset();
    expect(factory.build().name).toBe('Place 1');
  });

  it('keeps the sequence of each factory independent', () => {
    const first = makeFactory();
    const second = makeFactory();
    first.build();
    first.build();

    expect(second.build().name).toBe('Place 1');
  });
});

describe('definePersistedFactory', () => {
  it('builds the object and hands it to insert, returning the stored row', async () => {
    const insert = vi.fn((_database: TestDatabase, values: Place) =>
      Promise.resolve({ id: 7, ...values }),
    );
    const factory = definePersistedFactory<Place, { id: number } & Place>(
      ({ sequence }) => ({ name: `Place ${String(sequence)}`, score: 0 }),
      insert,
    );
    const database = { name: 'db' } as TestDatabase;

    const row = await factory.create(database, { score: 5 });

    expect(row).toEqual({ id: 7, name: 'Place 1', score: 5 });
    expect(insert).toHaveBeenCalledExactlyOnceWith(database, { name: 'Place 1', score: 5 });
    // Também se pode só construir, sem guardar.
    expect(factory.build().name).toBe('Place 2');
  });
});
