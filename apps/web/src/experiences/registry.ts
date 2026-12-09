import { createExperienceRegistry } from '@toan1/experience-sdk';
import { geometryStudioManifest } from './create/geometry-studio/manifest';
import { graphStudioManifest } from './create/graph-studio/manifest';
import { functionExplorerManifest } from './explore/function-explorer/manifest';
import { probabilityLabManifest } from './explore/probability-lab/manifest';
import { tangentDerivativeManifest } from './explore/tangent-derivative/manifest';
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
