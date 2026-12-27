import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const webSrc = path.join(root, 'apps', 'web', 'src');
const quizRoot = path.join(webSrc, 'data', 'hoc-toan', 'thcs-questions');

const entries = [];
for (const gradeNum of [6, 7, 8, 9]) {
  const dir = path.join(quizRoot, `lop${gradeNum}`);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue;
    const raw = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (!raw?.meta?.lesson) continue;
    entries.push({
      grade: gradeNum,
      lesson: raw.meta.lesson,
      title: raw.meta.title || raw.meta.lesson,
      totalQuestions: Array.isArray(raw.questions)
        ? raw.questions.length
        : (raw.meta.totalQuestions ?? 0),
      url: `/hoc-toan/trac-nghiem-thcs/lop-${gradeNum}/${raw.meta.lesson}/`,
    });
  }
}

const out = `// Auto-generated static index of THCS quiz pages (used by seo.ts & sitemap)
export interface ThcsQuizIndexEntry {
  grade: 6 | 7 | 8 | 9;
  lesson: string;
  title: string;
  totalQuestions: number;
  url: string;
}

export const thcsQuizIndex: ThcsQuizIndexEntry[] = ${JSON.stringify(entries, null, 2)};
`;

fs.writeFileSync(path.join(webSrc, 'lib', 'hoc-toan', 'thcs', 'quiz-index.ts'), out, 'utf8');
console.log('Generated thcs/quiz-index.ts with', entries.length, 'entries.');
