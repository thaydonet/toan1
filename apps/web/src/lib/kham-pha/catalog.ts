import type { GradeDiscoveryCatalog } from './schema';
import grade1 from '../../data/kham-pha/lop-1.json';
import grade2 from '../../data/kham-pha/lop-2.json';
import grade3 from '../../data/kham-pha/lop-3.json';
import grade4 from '../../data/kham-pha/lop-4.json';
import grade5 from '../../data/kham-pha/lop-5.json';
import grade6 from '../../data/kham-pha/lop-6.json';
import grade7 from '../../data/kham-pha/lop-7.json';
import grade8 from '../../data/kham-pha/lop-8.json';
import grade9 from '../../data/kham-pha/lop-9.json';
import grade10 from '../../data/kham-pha/lop-10.json';
import grade11 from '../../data/kham-pha/lop-11.json';
import grade12 from '../../data/kham-pha/lop-12.json';

export const gradeCatalogs: readonly GradeDiscoveryCatalog[] = [
  grade1,
  grade2,
  grade3,
  grade4,
  grade5,
  grade6,
  grade7,
  grade8,
  grade9,
  grade10,
  grade11,
  grade12,
] as GradeDiscoveryCatalog[];
export function getGradeCatalog(grade: number) {
  return gradeCatalogs.find((catalog) => catalog.grade === grade);
}
