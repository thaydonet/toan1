import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const gradeArg = process.argv.find((arg) => arg.startsWith('--grade='))?.split('=')[1];
const requestedGrade = gradeArg === undefined ? undefined : Number(gradeArg);
const gradeFiles = requestedGrade === undefined ? [1, 2, 3, 4, 5] : [requestedGrade];
const genericObjective = /^(?:Nắm vững|Hiểu rõ) kiến thức trọng tâm bài/;
const issues = [];
let lessons = 0;
let questions = 0;

// Load registered SVG presets from MathVisualSvg.tsx
const svgSource = await readFile(
  resolve(root, 'apps/web/src/components/hoc-toan/MathVisualSvg.tsx'),
  'utf8',
);
const validPresets = new Set([...svgSource.matchAll(/case\s+'([^']+)'/g)].map((m) => m[1]));

// Load defined generator IDs from grade1..5.ts
const validGenerators = new Set();
for (const g of [1, 2, 3, 4, 5]) {
  const genSource = await readFile(
    resolve(root, `apps/web/src/lib/hoc-toan/generators/grade${g}.ts`),
    'utf8',
  );
  for (const m of genSource.matchAll(/'(g[1-5]-[a-z0-9-]+)'/g)) {
    validGenerators.add(m[1]);
  }
  for (const m of genSource.matchAll(/mulBy\((\d+)\)/g)) {
    validGenerators.add(`g2-mul-${m[1]}`);
  }
  for (const m of genSource.matchAll(/divBy\((\d+)\)/g)) {
    validGenerators.add(`g2-div-${m[1]}`);
  }
  for (const m of genSource.matchAll(/table\((\d+),\s*'([×:])'\)/g)) {
    validGenerators.add(`g3-${m[2] === '×' ? 'mul' : 'div'}-${m[1]}`);
  }
  // Handle spread [3, 4, 6, 7, 8, 9].flatMap(...) in grade3.ts
  if (g === 3 && genSource.includes('[3, 4, 6, 7, 8, 9].flatMap')) {
    for (const f of [3, 4, 6, 7, 8, 9]) {
      validGenerators.add(`g3-mul-${f}`);
      validGenerators.add(`g3-div-${f}`);
    }
  }
}

function checkLatex(value, location) {
  const delimiters = [
    ['$$', '$$'],
    ['\\[', '\\]'],
    ['\\(', '\\)'],
    ['$', '$'],
  ];
  for (const [open, close] of delimiters) {
    const opens = value.split(open).length - 1;
    const closes = value.split(close).length - 1;
    if (opens !== closes) issues.push(`${location}: không cân bằng delimiter ${open}`);
  }
  for (const match of value.matchAll(/\\(?:frac|sqrt|text|mathrm|mathbf)\s*\{([^{}]*)\}/g)) {
    if (!match[1].trim()) issues.push(`${location}: đối số LaTeX rỗng`);
  }
}

function checkRawMarkdown(obj, location) {
  const text = JSON.stringify(obj);
  if (text.includes('**')) {
    issues.push(`${location}: còn ký tự ** thô trong dữ liệu`);
  }
  if (text.includes('`')) {
    issues.push(`${location}: còn ký tự backtick thô trong dữ liệu`);
  }
}

for (const grade of gradeFiles) {
  const file = resolve(root, `apps/web/src/data/hoc-toan/math${grade}.json`);
  let catalog;
  try {
    catalog = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    issues.push(`Lớp ${grade}: không đọc được JSON (${error.message})`);
    continue;
  }
  if (catalog.grade !== grade || !Array.isArray(catalog.chapters)) {
    issues.push(`Lớp ${grade}: schema catalog không hợp lệ`);
    continue;
  }
  const questionIds = new Set();
  const checkQuestion = (q, where) => {
    questions++;
    if (!q.id || questionIds.has(q.id)) {
      issues.push(`Lớp ${grade} ${where}: ID câu hỏi thiếu hoặc trùng (${q.id ?? 'rỗng'})`);
    }
    questionIds.add(q.id);
    if (
      !Array.isArray(q.options) ||
      q.options.length < 2 ||
      new Set(q.options).size !== q.options.length
    ) {
      issues.push(`Lớp ${grade} ${where}: đáp án lựa chọn bị thiếu hoặc trùng`);
    }
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= (q.options?.length ?? 0)) {
      issues.push(`Lớp ${grade} ${where}: chỉ số đáp án đúng không hợp lệ`);
    }
    if (q.visual && !validPresets.has(q.visual.preset)) {
      issues.push(`Lớp ${grade} ${where}: preset SVG không tồn tại (${q.visual.preset})`);
    }
    for (const [field, value] of Object.entries(q)) {
      if (typeof value === 'string') checkLatex(value, `Lớp ${grade} ${where}.${field}`);
    }
  };

  for (const chapter of catalog.chapters) {
    for (const lesson of chapter.lessons ?? []) {
      lessons++;
      const where = `${chapter.slug}/${lesson.slug}`;
      if (
        !lesson.objectives?.length ||
        lesson.objectives.some((x) => genericObjective.test(x.trim()))
      ) {
        issues.push(`Lớp ${grade} ${where}: mục tiêu mẫu chung chung`);
      }
      if (!lesson.ageBand) {
        issues.push(`Lớp ${grade} ${where}: thiếu ageBand`);
      }
      if (!lesson.visual && !lesson.manipulative) {
        issues.push(`Lớp ${grade} ${where}: thiếu cả visual lẫn manipulative`);
      }
      if (lesson.visual && !validPresets.has(lesson.visual.preset)) {
        issues.push(`Lớp ${grade} ${where}: preset SVG không tồn tại (${lesson.visual.preset})`);
      }
      for (const genId of lesson.generatorIds ?? []) {
        if (!validGenerators.has(genId)) {
          issues.push(`Lớp ${grade} ${where}: generatorId không tồn tại (${genId})`);
        }
      }
      if (!lesson.skills || lesson.skills.length < 2) {
        issues.push(
          `Lớp ${grade} ${where}: cần tối thiểu 2 skills (hiện có ${lesson.skills?.length ?? 0})`,
        );
      }
      if (!lesson.summaryCard?.length) {
        issues.push(`Lớp ${grade} ${where}: thiếu summaryCard`);
      }
      if (!lesson.commonMistakes?.length) {
        issues.push(`Lớp ${grade} ${where}: thiếu commonMistakes`);
      }
      if (!lesson.questions?.length || lesson.questions.length < 10) {
        issues.push(
          `Lớp ${grade} ${where}: phải có >= 10 câu hỏi (hiện có ${lesson.questions?.length ?? 0})`,
        );
      }
      const checkQs = (lesson.questions ?? []).filter((q) => (q.role ?? 'both') !== 'practice');
      if (checkQs.length < 5) {
        issues.push(
          `Lớp ${grade} ${where}: phải có >= 5 câu role check (hiện có ${checkQs.length})`,
        );
      }
      checkRawMarkdown(lesson, `Lớp ${grade} ${where}`);
      for (const q of lesson.questions ?? []) checkQuestion(q, where);
      for (const q of catalog.legacyQuestions ?? []) {
        if (lesson.skills?.some((skill) => skill.id === q.skillId)) {
          checkQuestion(q, `${where}/legacy`);
        }
      }
      for (const field of ['objectives', 'theory']) {
        for (const value of lesson[field] ?? []) {
          if (typeof value === 'string') checkLatex(value, `Lớp ${grade} ${where}.${field}`);
        }
      }
    }
    if (!chapter.review) {
      issues.push(`Lớp ${grade} ${chapter.slug}: thiếu chapter.review`);
    } else {
      if ((chapter.review.questions?.length ?? 0) < 10) {
        issues.push(
          `Lớp ${grade} ${chapter.slug}/review: phải có >= 10 câu hỏi (hiện có ${chapter.review.questions?.length ?? 0})`,
        );
      }
      for (const q of chapter.review.questions ?? []) checkQuestion(q, `${chapter.slug}/review`);
    }
  }

  if ((catalog.activities?.length ?? 0) < 3) {
    issues.push(
      `Lớp ${grade}: thiếu hoạt động thực hành (hiện có ${catalog.activities?.length ?? 0})`,
    );
  } else {
    for (const act of catalog.activities) {
      if (!act.manipulative) {
        issues.push(`Lớp ${grade} activity/${act.slug}: thiếu manipulative`);
      }
    }
  }

  const periodicExams = catalog.periodicExams ?? [];
  if (periodicExams.length !== 4) {
    issues.push(`Lớp ${grade}: phải có đủ 4 đề kiểm tra định kì (hiện có ${periodicExams.length})`);
  }
  const examSlugs = new Set();
  for (const exam of periodicExams) {
    if (!exam.slug || examSlugs.has(exam.slug)) {
      issues.push(`Lớp ${grade}: slug đề định kì thiếu hoặc trùng (${exam.slug ?? 'rỗng'})`);
    }
    examSlugs.add(exam.slug);
    for (const qid of exam.questionIds ?? []) {
      if (!questionIds.has(qid)) {
        issues.push(
          `Lớp ${grade}: đề định kì ${exam.slug} tham chiếu câu hỏi không tồn tại (${qid})`,
        );
      }
    }
  }
  console.log(
    `Lớp ${grade}: ${catalog.chapters.length} chủ đề, ${catalog.chapters.reduce((n, c) => n + (c.lessons?.length ?? 0), 0)} bài, ${periodicExams.length} đề định kì`,
  );
}

console.log(`Tổng: ${lessons} bài, ${questions} câu hỏi, ${issues.length} lỗi.`);
for (const issue of issues) console.log(`- ${issue}`);
process.exitCode = issues.length ? 1 : 0;
