import type { LearningCatalog } from '../catalog-helpers';

const cache = new Map<number, LearningCatalog>();

export async function loadGradeCatalog(grade: number): Promise<LearningCatalog | undefined> {
  if (cache.has(grade)) return cache.get(grade);
  let loaded: LearningCatalog | undefined;
  switch (grade) {
    case 1:
      loaded = (await import('./grade-1')).grade1;
      break;
    case 2:
      loaded = (await import('./grade-2')).grade2;
      break;
    case 3:
      loaded = (await import('./grade-3')).grade3;
      break;
    case 4:
      loaded = (await import('./grade-4')).grade4;
      break;
    case 5:
      loaded = (await import('./grade-5')).grade5;
      break;
    default:
      loaded = undefined;
  }
  if (loaded) cache.set(grade, loaded);
  return loaded;
}
