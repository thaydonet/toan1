import { MathEngineError, assertFiniteNumber } from './validation.js';

export interface Vector2D {
  x: number;
  y: number;
}

function validateVector(v: Vector2D, label = 'Vector'): void {
  assertFiniteNumber(v.x, `${label}.x`);
  assertFiniteNumber(v.y, `${label}.y`);
}

export function addVectors(a: Vector2D, b: Vector2D): Vector2D {
  validateVector(a, 'a');
  validateVector(b, 'b');
  return { x: a.x + b.x, y: a.y + b.y };
}

export function subtractVectors(a: Vector2D, b: Vector2D): Vector2D {
  validateVector(a, 'a');
  validateVector(b, 'b');
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scaleVector(v: Vector2D, scalar: number): Vector2D {
  validateVector(v, 'v');
  assertFiniteNumber(scalar, 'scalar');
  return { x: v.x * scalar, y: v.y * scalar };
}

export function dotProduct(a: Vector2D, b: Vector2D): number {
  validateVector(a, 'a');
  validateVector(b, 'b');
  return a.x * b.x + a.y * b.y;
}

export function vectorMagnitude(v: Vector2D): number {
  validateVector(v, 'v');
  return Math.hypot(v.x, v.y);
}

export function normalizeVector(v: Vector2D): Vector2D {
  const mag = vectorMagnitude(v);
  if (mag === 0) {
    throw new MathEngineError('INVALID_INPUT', 'Cannot normalize the zero vector (0, 0).');
  }
  return { x: v.x / mag, y: v.y / mag };
}

/**
 * Returns the undirected angle in radians [0, pi] between two non-zero 2D vectors.
 */
export function angleBetweenVectors(a: Vector2D, b: Vector2D): number {
  const magA = vectorMagnitude(a);
  const magB = vectorMagnitude(b);
  if (magA === 0 || magB === 0) {
    throw new MathEngineError('INVALID_INPUT', 'Angle is undefined for a zero vector.');
  }
  const cosTheta = Math.max(-1, Math.min(1, dotProduct(a, b) / (magA * magB)));
  return Math.acos(cosTheta);
}
