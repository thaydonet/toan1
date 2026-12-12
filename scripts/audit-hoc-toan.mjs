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
    if (!q.id || questionIds.has(q.id))
      issues.push(`Lớp ${grade} ${where}: ID câu hỏi thiếu hoặc trùng (${q.id ?? 'rỗng'})`);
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
    for (const [field, value] of Object.entries(q))
      if (typeof value === 'string') checkLatex(value, `Lớp ${grade} ${where}.${field}`);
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
      if (!lesson.questions?.length) issues.push(`Lớp ${grade} ${where}: chưa có câu hỏi`);
      for (const q of lesson.questions ?? []) checkQuestion(q, where);
      for (const q of catalog.legacyQuestions ?? []) {
        if (lesson.skills?.some((skill) => skill.id === q.skillId))
          checkQuestion(q, `${where}/legacy`);
      }
      for (const field of ['objectives', 'theory']) {
        for (const value of lesson[field] ?? [])
          if (typeof value === 'string') checkLatex(value, `Lớp ${grade} ${where}.${field}`);
      }
    }
    for (const q of chapter.review?.questions ?? []) checkQuestion(q, `${chapter.slug}/review`);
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
        issues.push(`Lớp ${grade}: đề định kì ${exam.slug} tham chiếu câu hỏi không tồn tại (${qid})`);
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
