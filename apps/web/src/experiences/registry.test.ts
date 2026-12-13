import { describe, expect, it } from 'vitest';
import { getExperiencePath } from '@toan1/experience-sdk';
import { checkBrowserSupport } from '../components/experience/support.js';
import { experienceRegistry, getExperienceLoader } from './registry.js';

describe('web experienceRegistry', () => {
  it('registers all Explore MVP, Create Studio, Play MVP, and fixture experiences with valid loaders', () => {
    const published = experienceRegistry.list({ status: 'published' });
    expect(published).toHaveLength(19);

    const ids = published.map((m) => m.id);
    expect(ids).toContain('function-explorer');
    expect(ids).toContain('tangent-derivative');
    expect(ids).toContain('vector-playground');
    expect(ids).toContain('probability-lab');
    expect(ids).toContain('graph-studio');
    expect(ids).toContain('geometry-studio');
    expect(ids).toContain('sieve-integers-lab');
    expect(ids).toContain('angles-triangles-lab');
    expect(ids).toContain('identities-thales-lab');
    expect(ids).toContain('circle-parabola-lab');
    expect(ids).toContain('conic-sections-lab');
    expect(ids).toContain('trig-unit-circle-lab');
    expect(ids).toContain('riemann-integral-lab');
    expect(ids).toContain('oxyz-space-lab');
    expect(ids).toContain('logic-puzzle');
    expect(ids).toContain('geometry-challenge');
    expect(ids).toContain('daily-challenge');
    expect(ids).toContain('harmonic-wave-fixture');
    expect(ids).toContain('number-balance-fixture');

    for (const item of published) {
      expect(getExperienceLoader(item.component)).toBeTypeOf('function');
      expect(getExperiencePath(item)).toMatch(/^\/(kham-pha|games|giai-toan|hoc-toan)\//);
    }
  });

  it('evaluates browser support requirements accurately', () => {
    const supported = checkBrowserSupport(['svg', 'canvas2d'], {
      svg: true,
      canvas2d: true,
      webgl: false,
    });
    expect(supported).toEqual({ supported: true, missing: [] });

    const unsupported = checkBrowserSupport(['svg', 'webgl'], {
      svg: true,
      canvas2d: true,
      webgl: false,
    });
    expect(unsupported).toEqual({ supported: false, missing: ['webgl'] });
  });
});
