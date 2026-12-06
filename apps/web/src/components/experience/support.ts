import type { ExperienceRequirement } from '@toan1/experience-sdk';

export interface BrowserCapabilities {
  svg: boolean;
  canvas2d: boolean;
  webgl: boolean;
}

export interface BrowserSupportResult {
  supported: boolean;
  missing: ExperienceRequirement[];
}

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (typeof document === 'undefined') {
    return { svg: true, canvas2d: true, webgl: true };
  }

  const svg =
    typeof document.createElementNS === 'function' &&
    Boolean(document.createElementNS('http://www.w3.org/2000/svg', 'svg').createSVGRect);

  try {
    const canvas = document.createElement('canvas');
    return {
      svg,
      canvas2d: Boolean(canvas.getContext('2d')),
      webgl: Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl')),
    };
  } catch {
    return { svg, canvas2d: false, webgl: false };
  }
}

/**
 * Checks whether current browser capabilities satisfy an experience's declared requirements.
 */
export function checkBrowserSupport(
  requirements: readonly ExperienceRequirement[] = [],
  capabilities: BrowserCapabilities = detectBrowserCapabilities(),
): BrowserSupportResult {
  const missing = requirements.filter((req) => !capabilities[req]);
  return {
    supported: missing.length === 0,
    missing,
  };
}
