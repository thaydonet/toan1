import { beforeAll, describe, expect, it } from 'vitest';
import { loadCore } from '../../scripts/supercalc/libs';
import type { ComputeResult } from '../../scripts/supercalc/types';
import { GIAI_TOAN_TOPICS, getGiaiToanTopicBySlug } from './topics';

let compute: (raw: string) => ComputeResult;

beforeAll(async () => {
  await loadCore();
  ({ compute } = await import('../../scripts/supercalc/engine'));
});

describe('GIAI_TOAN_TOPICS schema & links', () => {
  it('có đủ 12 chuyên đề, slug không trùng và relatedSlugs hợp lệ', () => {
    expect(GIAI_TOAN_TOPICS.length).toBeGreaterThanOrEqual(12);
    const slugs = new Set(GIAI_TOAN_TOPICS.map((t) => t.slug));
    expect(slugs.size).toBe(GIAI_TOAN_TOPICS.length);

    for (const topic of GIAI_TOAN_TOPICS) {
      expect(getGiaiToanTopicBySlug(topic.slug)).toBe(topic);
      expect(topic.formulas.length).toBeGreaterThanOrEqual(2);
      expect(topic.howToSteps.length).toBeGreaterThanOrEqual(3);
      expect(topic.examples.length).toBeGreaterThanOrEqual(3);
      expect(topic.faqs.length).toBeGreaterThanOrEqual(3);
      expect(topic.relatedSlugs.length).toBeGreaterThanOrEqual(3);
      for (const rel of topic.relatedSlugs) {
        expect(slugs.has(rel), `relatedSlug "${rel}" trong "${topic.slug}" không tồn tại`).toBe(
          true,
        );
      }
    }
  });
});

describe('GIAI_TOAN_TOPICS end-to-end qua compute()', () => {
  const allCommands = GIAI_TOAN_TOPICS.flatMap((topic) => [
    { label: `${topic.slug} [default]`, cmd: topic.defaultExpr },
    ...topic.examples.map((ex, i) => ({
      label: `${topic.slug} [ex ${i + 1}: ${ex.label}]`,
      cmd: ex.command,
    })),
  ]);

  it.each(allCommands)('$label → $cmd', ({ cmd }) => {
    const res = compute(cmd);
    expect(res.error, `Lỗi với lệnh "${cmd}": ${res.value}`).toBeFalsy();
    expect(String(res.value ?? '').trim().length).toBeGreaterThan(0);
  });
});
