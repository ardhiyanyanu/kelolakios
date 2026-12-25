import { DatabaseError } from 'pg';

/**
 * Whether a write failed because it refers to something that this Tenant does
 * not have. For references to the tables of a module that the writing module
 * may not use, which it therefore cannot check beforehand.
 */
export function isUnknownReference(error: unknown, constraint: string): boolean {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  return (
    cause instanceof DatabaseError &&
    cause.code === '23503' &&
    cause.constraint === constraint
  );
}
