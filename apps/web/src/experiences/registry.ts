import { createExperienceRegistry } from '@toan1/experience-sdk';
import { geometryStudioManifest } from './create/geometry-studio/manifest';
import { graphStudioManifest } from './create/graph-studio/manifest';
import { anglesTrianglesLabManifest } from './explore/angles-triangles-lab/manifest';
import { circleParabolaLabManifest } from './explore/circle-parabola-lab/manifest';
import { conicSectionsLabManifest } from './explore/conic-sections-lab/manifest';
import { functionExplorerManifest } from './explore/function-explorer/manifest';
import { identitiesThalesLabManifest } from './explore/identities-thales-lab/manifest';
import { oxyzSpaceLabManifest } from './explore/oxyz-space-lab/manifest';
import { probabilityLabManifest } from './explore/probability-lab/manifest';
import { riemannIntegralLabManifest } from './explore/riemann-integral-lab/manifest';
import { sieveIntegersLabManifest } from './explore/sieve-integers-lab/manifest';
import { tangentDerivativeManifest } from './explore/tangent-derivative/manifest';
import { trigUnitCircleLabManifest } from './explore/trig-unit-circle-lab/manifest';
import { vectorPlaygroundManifest } from './explore/vector-playground/manifest';
import { harmonicWaveManifest } from './fixtures/harmonic-wave/manifest';
import { numberBalanceManifest } from './fixtures/number-balance/manifest';
import { dailyChallengeManifest } from './play/daily-challenge/manifest';
import { geometryChallengeManifest } from './play/geometry-challenge/manifest';
import { logicPuzzleManifest } from './play/logic-puzzle/manifest';
import type { ExperienceComponentLoader, ExperienceDefinition } from './types';

const EXPERIENCE_DEFINITIONS: readonly ExperienceDefinition[] = [
  {
    manifest: functionExplorerManifest,
    load: () => import('./explore/function-explorer/FunctionExplorer'),
  },
  {
    manifest: tangentDerivativeManifest,
    load: () => import('./explore/tangent-derivative/TangentDerivative'),
  },
  {
    manifest: vectorPlaygroundManifest,
    load: () => import('./explore/vector-playground/VectorPlayground'),
  },
  {
    manifest: probabilityLabManifest,
    load: () => import('./explore/probability-lab/ProbabilityLab'),
  },
  {
    manifest: sieveIntegersLabManifest,
    load: () => import('./explore/sieve-integers-lab/SieveIntegersLab'),
  },
  {
    manifest: anglesTrianglesLabManifest,
    load: () => import('./explore/angles-triangles-lab/AnglesTrianglesLab'),
  },
  {
    manifest: identitiesThalesLabManifest,
    load: () => import('./explore/identities-thales-lab/IdentitiesThalesLab'),
  },
  {
    manifest: circleParabolaLabManifest,
    load: () => import('./explore/circle-parabola-lab/CircleParabolaLab'),
  },
  {
    manifest: conicSectionsLabManifest,
    load: () => import('./explore/conic-sections-lab/ConicSectionsLab'),
  },
  {
    manifest: trigUnitCircleLabManifest,
    load: () => import('./explore/trig-unit-circle-lab/TrigUnitCircleLab'),
  },
  {
    manifest: riemannIntegralLabManifest,
    load: () => import('./explore/riemann-integral-lab/RiemannIntegralLab'),
  },
  {
    manifest: oxyzSpaceLabManifest,
    load: () => import('./explore/oxyz-space-lab/OxyzSpaceLab'),
  },
  {
    manifest: graphStudioManifest,
    load: () => import('./create/graph-studio/GraphStudio'),
  },
  {
    manifest: geometryStudioManifest,
    load: () => import('./create/geometry-studio/GeometryStudio'),
  },
  {
    manifest: logicPuzzleManifest,
    load: () => import('./play/logic-puzzle/LogicPuzzle'),
  },
  {
    manifest: geometryChallengeManifest,
    load: () => import('./play/geometry-challenge/GeometryChallenge'),
  },
  {
    manifest: dailyChallengeManifest,
    load: () => import('./play/daily-challenge/DailyChallengeGame'),
  },
  {
    manifest: harmonicWaveManifest,
    load: () => import('./fixtures/harmonic-wave/HarmonicWaveFixture'),
  },
  {
    manifest: numberBalanceManifest,
    load: () => import('./fixtures/number-balance/NumberBalanceFixture'),
  },
];

export const experienceRegistry = createExperienceRegistry(
  EXPERIENCE_DEFINITIONS.map((def) => def.manifest),
);

const COMPONENT_LOADERS = new Map<string, ExperienceComponentLoader>(
  EXPERIENCE_DEFINITIONS.map((def) => [def.manifest.component, def.load]),
);

export function getExperienceLoader(componentKey: string): ExperienceComponentLoader | undefined {
  return COMPONENT_LOADERS.get(componentKey);
}
