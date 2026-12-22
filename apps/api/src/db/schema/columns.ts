import { timestamp } from 'drizzle-orm/pg-core';

/** Instante com fuso horário, lido como `Date`. */
export const instant = () => timestamp({ withTimezone: true, mode: 'date' });
/** Momento da criação da linha. */
export const createdAt = () => instant().notNull().defaultNow();
/** Momento da última alteração da linha. */
export const updatedAt = () =>
  instant()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
