import type { TestDatabase } from './database';

/** Contexto que a definição de uma fábrica recebe. */
export interface FactoryContext {
  /** Número de ordem do objeto construído por esta fábrica (começa em 1). */
  readonly sequence: number;
}

/** Fábrica de objetos de teste com valores por omissão válidos e únicos. */
export interface Factory<T extends object> {
  /** Constrói um objeto; `overrides` substitui os valores por omissão. */
  build(overrides?: Partial<T>): T;
  /** Constrói vários objetos (cada um com o seu número de ordem). */
  buildList(count: number, overrides?: Partial<T>): T[];
  /** Repõe o contador (por exemplo, para os testes que esperam valores previsíveis). */
  reset(): void;
}

/** Fábrica que também guarda o objeto na base de dados de teste. */
export interface PersistedFactory<T extends object, Row> extends Factory<T> {
  /** Constrói o objeto e guarda-o; devolve o resultado de `insert`. */
  create(database: TestDatabase, overrides?: Partial<T>): Promise<Row>;
}

/**
 * Define uma fábrica de objetos de teste.
 *
 * ```ts
 * const placeFactory = defineFactory(({ sequence }) => ({ name: `Place ${sequence}`, score: 0 }));
 * placeFactory.build({ score: 10 }); // { name: 'Place 1', score: 10 }
 * ```
 *
 * @param definition Devolve os valores por omissão, a partir do número de ordem.
 */
export function defineFactory<T extends object>(
  definition: (context: FactoryContext) => T,
): Factory<T> {
  let sequence = 0;
  const build = (overrides: Partial<T> = {}): T => {
    sequence += 1;
    return { ...definition({ sequence }), ...overrides };
  };
  return {
    build,
    buildList(count, overrides) {
      return Array.from({ length: count }, () => build(overrides));
    },
    reset() {
      sequence = 0;
    },
  };
}

/**
 * Define uma fábrica que também guarda os objetos na base de dados de teste. As tarefas que criam
 * tabelas (BD-01 e seguintes) usam-na com o Drizzle:
 *
 * ```ts
 * const userFactory = definePersistedFactory(
 *   ({ sequence }) => ({ email: `user${sequence}@example.test` }),
 *   async (database, values) => (await database.database.orm.insert(users).values(values).returning())[0],
 * );
 * ```
 *
 * @param definition Valores por omissão.
 * @param insert Guarda o objeto construído e devolve o resultado (por exemplo, a linha criada).
 */
export function definePersistedFactory<T extends object, Row>(
  definition: (context: FactoryContext) => T,
  insert: (database: TestDatabase, values: T) => Promise<Row>,
): PersistedFactory<T, Row> {
  const factory = defineFactory(definition);
  return {
    ...factory,
    create(database, overrides) {
      return insert(database, factory.build(overrides));
    },
  };
}
