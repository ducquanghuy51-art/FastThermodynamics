import { deepFreeze } from '../internal/utils/freeze.js';
import type { ErrorCode, ErrorDetails } from '../types/index.js';

export const FASTTHERMODYNAMICS_ERROR_CODES = deepFreeze([
  'INVALID_OPTION',
  'INVALID_ID',
  'MISSING_FIELD',
  'NOT_FOUND',
  'DUPLICATE_ID',
  'WRONG_KIND',
  'INVALID_INPUT',
  'PARSE_ERROR',
  'COMPUTATION_FAILED',
  'LIMIT_EXCEEDED',
  'ABORTED',
  'IO_ERROR',
] as const);

const ERROR_CODE_SET: ReadonlySet<string> = new Set(FASTTHERMODYNAMICS_ERROR_CODES);

export class FastThermodynamicsError extends Error {
  public readonly code: ErrorCode;
  public readonly operation: string;
  public readonly details: ErrorDetails | undefined;

  constructor(
    code: ErrorCode,
    operation: string,
    message: string,
    details?: ErrorDetails,
  ) {
    super(`[${code}] ${operation}: ${message}`);
    this.name = 'FastThermodynamicsError';
    this.code = code;
    this.operation = operation;
    this.details = details !== undefined ? deepFreeze({ ...details }) : undefined;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function isFastThermodynamicsError(value: unknown): value is FastThermodynamicsError {
  return value instanceof FastThermodynamicsError;
}

export function isFastThermodynamicsErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && ERROR_CODE_SET.has(value);
}
