import type { ComponentType } from 'react';
import type { ExperienceManifest } from '@toan1/experience-sdk';

export interface ExperienceComponentProps {
  manifest: ExperienceManifest;
}

export type ExperienceComponentLoader = () => Promise<{
  default: ComponentType<ExperienceComponentProps>;
}>;

export interface ExperienceDefinition {
  manifest: ExperienceManifest;
  load: ExperienceComponentLoader;
}
