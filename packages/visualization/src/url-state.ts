import {
  MathEngineError,
  deserializeGraphConfig,
  serializeGraphConfig,
  type SerializedGraphConfig,
} from '@toan1/math-engine';
import {
  deserializeGeometryConfig,
  serializeGeometryConfig,
  type SerializedGeometryConfig,
} from './geometry-schema.js';

export const MAX_URL_STATE_LENGTH = 4096;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const mod = padded.length % 4;
  const base64 = mod === 0 ? padded : padded + '='.repeat(4 - mod);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeStateToParam(rawJson: string): string {
  const bytes = new TextEncoder().encode(rawJson);
  const encoded = bytesToBase64Url(bytes);
  if (encoded.length > MAX_URL_STATE_LENGTH) {
    throw new MathEngineError(
      'LIMIT_EXCEEDED',
      `Encoded state exceeds URL limit (${MAX_URL_STATE_LENGTH} chars).`,
    );
  }
  return encoded;
}

export function decodeStateFromParam(param: string): string {
  if (typeof param !== 'string' || param.length === 0 || param.length > MAX_URL_STATE_LENGTH) {
    throw new MathEngineError('INVALID_SCHEMA', 'Invalid or oversized state parameter.');
  }

  try {
    const bytes = base64UrlToBytes(param);
    return new TextDecoder().decode(bytes);
  } catch {
    throw new MathEngineError('INVALID_SCHEMA', 'Malformed base64url state parameter.');
  }
}

export function encodeGraphConfigToUrlParam(config: SerializedGraphConfig): string {
  return encodeStateToParam(serializeGraphConfig(config));
}

export function decodeGraphConfigFromUrlParam(param: string): SerializedGraphConfig {
  return deserializeGraphConfig(decodeStateFromParam(param));
}

export function encodeGeometryConfigToUrlParam(config: SerializedGeometryConfig): string {
  return encodeStateToParam(serializeGeometryConfig(config));
}

export function decodeGeometryConfigFromUrlParam(param: string): SerializedGeometryConfig {
  return deserializeGeometryConfig(decodeStateFromParam(param));
}
