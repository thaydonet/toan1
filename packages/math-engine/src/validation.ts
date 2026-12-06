export const MAX_EXPRESSION_LENGTH = 256;
export const MAX_AST_DEPTH = 32;
export const MAX_SAMPLES = 5000;

export type MathEngineErrorCode =
  'INVALID_INPUT' | 'SYNTAX_ERROR' | 'UNSUPPORTED_OPERATION' | 'LIMIT_EXCEEDED' | 'INVALID_SCHEMA';

export class MathEngineError extends Error {
  readonly code: MathEngineErrorCode;

  constructor(code: MathEngineErrorCode, message: string) {
    super(message);
    this.name = 'MathEngineError';
    this.code = code;
  }
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function assertFiniteNumber(value: unknown, label: string): number {
  if (!isFiniteNumber(value)) {
    throw new MathEngineError('INVALID_INPUT', `${label} must be a finite number.`);
  }
  return value;
}

export function assertValidRange(min: number, max: number, label = 'Range'): void {
  assertFiniteNumber(min, `${label} min`);
  assertFiniteNumber(max, `${label} max`);
  if (min >= max) {
    throw new MathEngineError(
      'INVALID_INPUT',
      `${label} min (${min}) must be less than max (${max}).`,
    );
  }
}
