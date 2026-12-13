import { FastThermodynamicsError } from '../../errors/index.js';
import type { Identifier } from '../../types/index.js';

const IDENTIFIER_REGEX = /^[A-Za-z][A-Za-z0-9_-]*$/;

export function assertPlainObject(
  value: unknown,
  operation: string,
  field = 'input',
): asserts value is Record<string, unknown> {
  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      operation,
      `Expected plain object for "${field}".`,
      { field, expected: 'plain object', received: typeof value },
    );
  }
}

export function rejectUnknownKeys(
  obj: Record<string, unknown>,
  allowedKeys: readonly string[],
  operation: string,
): void {
  const allowed = new Set(allowedKeys);
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new FastThermodynamicsError(
        'INVALID_OPTION',
        operation,
        `Unknown option key "${key}".`,
        { field: key, expected: allowedKeys.join(', '), received: key },
      );
    }
  }
}

export function validateIdentifier(id: unknown, operation: string): Identifier {
  if (typeof id !== 'string' || !IDENTIFIER_REGEX.test(id)) {
    throw new FastThermodynamicsError(
      'INVALID_ID',
      operation,
      `Identifier must match /^[A-Za-z][A-Za-z0-9_-]*$/.`,
      { field: 'id', expected: '/^[A-Za-z][A-Za-z0-9_-]*$/', received: id },
    );
  }
  return id;
}

export function validateFinite(value: unknown, field: string, operation: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      operation,
      `Field "${field}" must be a finite number.`,
      { field, expected: 'finite number', received: value },
    );
  }
  return value;
}

export function validatePositive(value: unknown, field: string, operation: string): number {
  const num = validateFinite(value, field, operation);
  if (num <= 0) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      operation,
      `Field "${field}" must be strictly positive (> 0).`,
      { field, expected: '> 0', received: num },
    );
  }
  return num;
}

export function validateNonNegative(value: unknown, field: string, operation: string): number {
  const num = validateFinite(value, field, operation);
  if (num < 0) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      operation,
      `Field "${field}" must be non-negative (>= 0).`,
      { field, expected: '>= 0', received: num },
    );
  }
  return num;
}

export function validateRange(
  value: unknown,
  min: number,
  max: number,
  field: string,
  operation: string,
): number {
  const num = validateFinite(value, field, operation);
  if (num < min || num > max) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      operation,
      `Field "${field}" must be within [${min}, ${max}].`,
      { field, expected: `[${min}, ${max}]`, received: num },
    );
  }
  return num;
}
