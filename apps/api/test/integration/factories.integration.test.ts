import { describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { definePersistedFactory, useTestDatabase, type TestDatabase } from '../support';

interface PlaceValues {
  name: string;
  elevationMetres: number;
}

/** Fábrica de exemplo: mostra como as tarefas seguintes (BD-01 e outras) guardam dados de teste. */
const placeFactory = definePersistedFactory<PlaceValues, { id: number; name: string }>(
  ({ sequence }) => ({ name: `Place ${String(sequence)}`, elevationMetres: 10 * sequence }),
  async (database, values) => {
    const result = await database.database.orm.execute<{ id: number; name: string }>(
      sql`insert into place_example (name, elevation_metres)
          values (${values.name}, ${values.elevationMetres})
          returning id, name`,
    );
    const row = result.rows[0];
    if (row === undefined) throw new Error('insert returned no row');
    return row;
  },
);

async function prepare(database: TestDatabase): Promise<void> {
  await database.database.orm.execute(
    sql`create table place_example (
          id serial primary key,
          name text not null,
          elevation_metres integer not null
        )`,
  );
}

describe('persisted factories (scope: test)', () => {
  const getDatabase = useTestDatabase({ scope: 'test' });

  it.each(['first', 'second'])(
    'stores rows only in the database of the test (%s test)',
    async () => {
      const database = getDatabase();
      await prepare(database);
      placeFactory.reset();

      const created = await placeFactory.create(database, { elevationMetres: 5 });
      const count = await database.database.orm.execute<{ total: string }>(
        sql`select count(*)::text as total from place_example`,
      );

      expect(created).toEqual({ id: 1, name: 'Place 1' });
      expect(count.rows[0]?.total).toBe('1');
    },
  );
});
