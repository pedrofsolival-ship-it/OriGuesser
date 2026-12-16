import { describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { useTestDatabase } from '../support';

describe('PostgreSQL with PostGIS', () => {
  const getDatabase = useTestDatabase();

  it('has PostGIS 3 available', async () => {
    const result = await getDatabase().database.orm.execute<{ version: string }>(
      sql`select postgis_lib_version() as version`,
    );

    expect(result.rows[0]?.version).toMatch(/^3\./);
  });

  it('measures geography distances in metres (one degree of latitude at the equator)', async () => {
    const result = await getDatabase().database.orm.execute<{ metres: number }>(
      sql`select ST_Distance(
            'SRID=4326;POINT(0 0)'::geography,
            'SRID=4326;POINT(0 1)'::geography
          ) as metres`,
    );

    // Um grau de latitude no equador mede cerca de 110 574 m no elipsoide WGS 84.
    expect(result.rows[0]?.metres).toBeGreaterThan(110_500);
    expect(result.rows[0]?.metres).toBeLessThan(110_650);
  });
});
