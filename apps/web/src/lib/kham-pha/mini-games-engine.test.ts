import { describe, expect, it } from 'vitest';
import { experienceRegistry } from '../../experiences/registry';
import {
  ANGLE_ROUNDS,
  DISCOVERY_MINI_GAMES,
  FRACTION_ROUNDS,
  LINEAR_ROUNDS,
  PARABOLA_ROUNDS,
  TANGENT_ROUNDS,
  VECTOR_ROUNDS,
  classifyAngle,
  evaluateAngleShot,
  evaluateFractionOrder,
  evaluateLinearTrajectory,
  evaluateParabolaShot,
  evaluateTangentHunt,
  evaluateVectorMission,
  getMiniGameBySlug,
} from './mini-games-engine';

describe('kham-pha mini-games engine', () => {
  it('defines 6 unique thematic mini-games with valid related labs', () => {
    expect(DISCOVERY_MINI_GAMES).toHaveLength(6);
    expect(new Set(DISCOVERY_MINI_GAMES.map((g) => g.id)).size).toBe(6);
    expect(new Set(DISCOVERY_MINI_GAMES.map((g) => g.slug)).size).toBe(6);

    const publishedSlugs = new Set(
      experienceRegistry.list({ status: 'published' }).map((e) => e.slug),
    );
    for (const game of DISCOVERY_MINI_GAMES) {
      expect(getMiniGameBySlug(game.slug)?.id).toBe(game.id);
      expect(publishedSlugs.has(game.relatedLabSlug)).toBe(true);
    }
  });

  it('evaluates angle archery rounds and classifies angles accurately', () => {
    expect(classifyAngle(30)).toBe('nhon');
    expect(classifyAngle(90)).toBe('vuong');
    expect(classifyAngle(135)).toBe('tu');
    expect(classifyAngle(180)).toBe('bet');

    for (const r of ANGLE_ROUNDS) {
      expect(evaluateAngleShot(r.targetDeg, r.targetDeg).hit).toBe(true);
    }
    expect(evaluateAngleShot(15, 90).hit).toBe(false);
  });

  it('evaluates fraction orders including equivalent fractions', () => {
    expect(evaluateFractionOrder(1, 2, 1, 2, 4).hit).toBe(false);
    expect(evaluateFractionOrder(2, 4, 1, 2, 4).hit).toBe(true);
    expect(evaluateFractionOrder(4, 8, 1, 2, 4).hit).toBe(true);
    expect(evaluateFractionOrder(3, 8, 1, 2, 4).hit).toBe(false);

    for (const r of FRACTION_ROUNDS) {
      const factor = r.minDen ? Math.ceil(r.minDen / r.targetDen) : 1;
      expect(
        evaluateFractionOrder(
          r.targetNum * factor,
          r.targetDen * factor,
          r.targetNum,
          r.targetDen,
          r.minDen,
        ).hit,
      ).toBe(true);
    }
  });

  it('verifies winning solutions for all linear, parabola, vector, and tangent rounds', () => {
    for (const r of LINEAR_ROUNDS) {
      expect(evaluateLinearTrajectory(r.solution[0], r.solution[1], r.gates).hit).toBe(true);
    }
    expect(evaluateLinearTrajectory(0, 0, LINEAR_ROUNDS[0]!.gates).hit).toBe(false);

    for (const r of PARABOLA_ROUNDS) {
      expect(evaluateParabolaShot(r.solution[0], r.solution[1], r).hit).toBe(true);
    }
    expect(evaluateParabolaShot(0.5, 1, PARABOLA_ROUNDS[0]!).hit).toBe(false);

    for (const r of VECTOR_ROUNDS) {
      expect(evaluateVectorMission(r.u, r.solutionV, r).hit).toBe(true);
    }
    expect(evaluateVectorMission([2, 1], [1, 1], VECTOR_ROUNDS[4]!).hit).toBe(false);

    for (const r of TANGENT_ROUNDS) {
      expect(evaluateTangentHunt(r.solutionX0, r).hit).toBe(true);
    }
    expect(evaluateTangentHunt(-3, TANGENT_ROUNDS[0]!).hit).toBe(false);
  });
});
