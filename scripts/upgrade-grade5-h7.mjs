import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chapterContent } from './h7/chapters.mjs';
import { chapterPools } from './h7/pools.mjs';
import { deepClean, makeRng, toQuestion } from './h7/helpers.mjs';

const root = resolve(import.meta.dirname, '..');
const file = resolve(root, 'apps/web/src/data/hoc-toan/math5.json');
const catalog = deepClean(JSON.parse(await readFile(file, 'utf8')));

if (catalog.grade !== 5) throw new Error('File không phải Toán Lớp 5');
if (catalog.chapters.length !== 12)
  throw new Error(`Số chủ đề không khớp: ${catalog.chapters.length}`);
if (chapterContent.length !== 12 || chapterPools.length !== 12)
  throw new Error('Thiếu cấu hình chủ đề');

const genericObjective = /^(?:Nắm vững|Hiểu rõ) kiến thức trọng tâm bài/;

/* Sửa các đề gốc bị vỡ dấu LaTeX nếu phát hiện (thừa $, \\frac nằm ngoài $...$). */
const promptRepairs = {};

function repairEqualFractionDistractors(questions) {
  const fracPattern = /^\$\\frac\{(\d+)\}\{(\d+)\}\$$/;
  for (const question of questions) {
    if (question.prompt.includes('tối giản')) continue;
    const correctText = question.options[question.correct] ?? '';
    const correctMatch = correctText.match(fracPattern);
    if (!correctMatch) continue;
    const cn = Number(correctMatch[1]);
    const cd = Number(correctMatch[2]);
    question.options = question.options.map((option, index) => {
      if (index === question.correct) return option;
      const match = option.match(fracPattern);
      if (!match) return option;
      const n = Number(match[1]);
      const d = Number(match[2]);
      if (n * cd !== cn * d) return option;
      for (let delta = 1; delta < 20; delta += 1) {
        const candidate = `$\\frac{${cn + delta}}{${cd}}$`;
        const candidateValueEqual = (cn + delta) * cd === cn * cd;
        if (!candidateValueEqual && !question.options.includes(candidate)) return candidate;
      }
      return option;
    });
  }
}

catalog.version = 2;
catalog.chapters.forEach((chapter, chapterIndex) => {
  const content = chapterContent[chapterIndex];
  const pool = chapterPools[chapterIndex];
  if (!pool.length) throw new Error(`Chủ đề ${chapter.slug} thiếu kho câu hỏi`);

  chapter.lessons.forEach((lesson, lessonIndex) => {
    lesson.ageBand = 'upper';
    lesson.objectives = [
      `${lesson.title}: ${content.objectives[0]}`,
      content.objectives[1],
      content.objectives[2],
    ];
    lesson.visual = {
      kind: 'svg-preset',
      ...content.visuals[lessonIndex % content.visuals.length],
    };
    const manipulative = content.manipulatives[lessonIndex % content.manipulatives.length];
    lesson.manipulative = {
      ...manipulative,
      initialConfig: { ...manipulative.initialConfig },
      tasks: [...manipulative.tasks],
    };
    lesson.generatorIds = [...content.generatorIds];
    lesson.summaryCard = [
      lesson.objectives[0],
      lesson.objectives[1],
      lesson.objectives[2],
      `Luyện tập ${lesson.title.toLocaleLowerCase('vi')} bằng hình ảnh và học cụ tương tác.`,
    ];
    lesson.ttsSummary = `${lesson.title}. ${lesson.objectives.join(' ')}`;
    lesson.commonMistakes = content.mistakes.map((item) => ({ ...item }));

    const firstSkillId = lesson.skills[0]?.id ?? lesson.slug;
    if (!lesson.skills.length) {
      lesson.skills.push({
        id: lesson.slug,
        title: lesson.title,
        method: content.skill.method,
        examples: [],
      });
    }
    const secondSkillId = `${lesson.slug}-skill-2`;
    if (!lesson.skills.some((skill) => skill.id === secondSkillId)) {
      lesson.skills.push({
        id: secondSkillId,
        title: content.skill.title,
        method: content.skill.method,
        examples: content.skill.examples.map((example) => ({ ...example })),
      });
    }

    lesson.questions = lesson.questions.filter((question) => !/-x\d+$/.test(question.id));
    lesson.questions.forEach((question) => {
      if (promptRepairs[question.id]) question.prompt = promptRepairs[question.id];
    });
    repairEqualFractionDistractors(lesson.questions);
    lesson.questions.forEach((question, questionIndex) => {
      question.skillId = questionIndex % 2 === 0 ? firstSkillId : secondSkillId;
      question.role = questionIndex < 3 ? 'practice' : 'check';
      question.difficulty = ['basic', 'standard', 'challenge'][questionIndex % 3];
      question.questionType = 'mcq';
    });

    const start = (lessonIndex * 5) % pool.length;
    const shuffleRng = makeRng(`${lesson.slug}:shuffle`);
    while (lesson.questions.length < 10) {
      const index = lesson.questions.length;
      const builder = pool[(start + index) % pool.length];
      const spec = builder(makeRng(`${lesson.slug}:x${index + 1}`));
      lesson.questions.push(
        toQuestion(
          `${lesson.slug}-x${index + 1}`,
          secondSkillId,
          spec,
          shuffleRng,
          ['basic', 'standard', 'challenge'][index % 3],
          'check',
        ),
      );
    }
  });

  const candidates = [];
  let round = 0;
  while (candidates.length < 10) {
    let added = false;
    for (const lesson of chapter.lessons) {
      const question = lesson.questions[round];
      if (!question) continue;
      candidates.push(question);
      added = true;
      if (candidates.length === 10) break;
    }
    if (!added) break;
    round += 1;
  }
  if (candidates.length < 10)
    throw new Error(`Chủ đề ${chapter.slug} không đủ câu cho phần ôn tập`);

  chapter.review = {
    ageBand: 'upper',
    slug: `${chapter.slug}-review`,
    title: `Ôn tập ${chapter.title}`,
    number: 0,
    prerequisites: `Em đã hoàn thành các bài trong chủ đề ${chapter.title}.`,
    objectives: [...content.objectives],
    duration: 25,
    theory: [
      `Hệ thống lại các ý chính của chủ đề ${chapter.title}.`,
      'Đọc kĩ đề, thực hiện từng bước rồi kiểm tra lại kết quả.',
    ],
    skills: [
      {
        id: `${chapter.slug}-review-skill`,
        title: 'Ôn tập tổng hợp',
        method: 'Làm từng câu, nói rõ cách làm và kiểm tra đáp án.',
        examples: [],
      },
      {
        id: `${chapter.slug}-review-skill-2`,
        title: content.skill.title,
        method: content.skill.method,
        examples: content.skill.examples.map((example) => ({ ...example })),
      },
    ],
    questions: candidates.map((question, index) => ({
      ...question,
      id: `${chapter.slug}-review-q${index + 1}`,
      role: 'check',
    })),
    visual: { kind: 'svg-preset', ...content.visuals[0] },
    manipulative: {
      ...content.manipulatives[0],
      initialConfig: { ...content.manipulatives[0].initialConfig },
      tasks: ['Ôn lại một kiến thức.', 'Tự tạo một ví dụ.', 'Kiểm tra đáp án.'],
    },
    generatorIds: [...content.generatorIds],
    summaryCard: [...content.objectives],
    ttsSummary: `Ôn tập ${chapter.title}. ${content.objectives.join(' ')}`,
    commonMistakes: content.mistakes.map((item) => ({ ...item })),
  };
});

const activityUpgrades = [
  {
    steps: [
      'Cắt một hình tam giác và một hình thang từ giấy màu, đo đáy và chiều cao tương ứng bằng thước.',
      'Tính diện tích hình tam giác và hình thang theo công thức đã học, ghi đơn vị cm².',
      'Dùng compa vẽ hình tròn bán kính 4 cm, tính chu vi và diện tích với π = 3,14.',
    ],
    deliverable: 'Bộ hình cắt dán kèm công thức và phép tính diện tích tam giác, thang, tròn.',
    manipulative: {
      id: 'geometry-area',
      title: 'Cắt ghép diện tích tương tác',
      prompt: 'Kéo đáy và chiều cao để tính diện tích tam giác, hình thang và hình tròn.',
      initialConfig: { mode: 'triangle', length: 8, width: 5 },
      tasks: [
        'Tính diện tích tam giác.',
        'Đổi sang hình thang.',
        'Chọn bán kính 4 cm cho hình tròn.',
      ],
    },
  },
  {
    steps: [
      'Đo chiều dài, chiều rộng, chiều cao của một hộp giấy hình hộp chữ nhật bằng thước xăng-ti-mét.',
      'Tính diện tích xung quanh, diện tích toàn phần và thể tích của chiếc hộp.',
      'Gấp hình khai triển thành một hình lập phương cạnh 5 cm và tính thể tích của nó.',
    ],
    deliverable: 'Mô hình hình hộp kèm bảng tính diện tích xung quanh, toàn phần và thể tích.',
    manipulative: {
      id: 'solid-3d-net',
      title: 'Khai triển và thể tích hình khối',
      prompt: 'Mở hình khai triển, đếm khối lập phương đơn vị và tính thể tích.',
      initialConfig: { mode: 'net', length: 5, width: 4, height: 3 },
      tasks: ['Mở hình hộp.', 'Đếm khối một lớp.', 'Tính thể tích và toàn phần.'],
    },
  },
  {
    steps: [
      'Khảo sát sở thích môn học của 20 bạn trong lớp và ghi số liệu vào bảng.',
      'Tính tỉ số phần trăm của từng nhóm so với tổng số bạn.',
      'Biểu diễn tỉ lệ phần trăm trên biểu đồ hình quạt tròn và đọc phần lớn nhất.',
    ],
    deliverable: 'Bảng tỉ số phần trăm kèm biểu đồ hình quạt tròn hoàn chỉnh.',
    manipulative: {
      id: 'motion-chart',
      title: 'Biểu đồ hình quạt tròn',
      prompt: 'Chạm từng phần quạt để xem tỉ lệ phần trăm và số bạn tương ứng.',
      initialConfig: {
        mode: 'pie',
        total: 20,
        data: [
          { label: 'Toán', percent: 30 },
          { label: 'Tiếng Việt', percent: 25 },
          { label: 'Tiếng Anh', percent: 20 },
          { label: 'Khác', percent: 25 },
        ],
      },
      tasks: ['Chạm phần Toán.', 'Đọc 30%.', 'Tính số bạn thích Toán.'],
    },
  },
];

catalog.activities.forEach((activity, index) => {
  const upgrade = activityUpgrades[index];
  if (!upgrade) return;
  activity.steps = [...upgrade.steps];
  activity.deliverable = upgrade.deliverable;
  activity.manipulative = {
    ...upgrade.manipulative,
    initialConfig: { ...upgrade.manipulative.initialConfig },
    tasks: [...upgrade.manipulative.tasks],
  };
});

function pickExamQuestionIds(chapterIndexes, count = 10) {
  const lessons = chapterIndexes.flatMap((index) => catalog.chapters[index].lessons);
  const ids = [];
  let round = 0;
  while (ids.length < count) {
    let added = false;
    for (const lesson of lessons) {
      const question = lesson.questions[round];
      if (!question) continue;
      ids.push(question.id);
      added = true;
      if (ids.length === count) break;
    }
    if (!added) break;
    round += 1;
  }
  if (ids.length < count) throw new Error('Không đủ câu hỏi để tạo đề định kì');
  return ids;
}

catalog.periodicExams = [
  {
    slug: 'lop-5-giua-hoc-ki-1',
    title: 'Đề ôn Giữa học kì 1',
    scope: 'Chủ đề 1 – 3: Ôn tập phân số, số thập phân, đơn vị đo diện tích',
    duration: 35,
    questionIds: pickExamQuestionIds([0, 1, 2]),
  },
  {
    slug: 'lop-5-cuoi-hoc-ki-1',
    title: 'Đề ôn Cuối học kì 1',
    scope: 'Chủ đề 1 – 6: Số thập phân, diện tích hình phẳng và ôn tập học kì 1',
    duration: 40,
    questionIds: pickExamQuestionIds([0, 1, 2, 3, 4, 5]),
  },
  {
    slug: 'lop-5-giua-hoc-ki-2',
    title: 'Đề ôn Giữa học kì 2',
    scope: 'Chủ đề 7 – 9: Tỉ số phần trăm, thể tích và diện tích thể tích hình khối',
    duration: 40,
    questionIds: pickExamQuestionIds([6, 7, 8]),
  },
  {
    slug: 'lop-5-cuoi-nam',
    title: 'Đề ôn Cuối năm',
    scope: 'Chủ đề 7 – 12: Tỉ số phần trăm, chuyển động đều, biểu đồ quạt tròn và ôn tập cuối năm',
    duration: 45,
    questionIds: pickExamQuestionIds([6, 7, 8, 9, 10, 11]),
  },
];

/* ------------------------------- Kiểm tra -------------------------------- */

const ids = new Set();
const allQuestions = [];
for (const chapter of catalog.chapters) {
  for (const lesson of chapter.lessons) {
    if (lesson.questions.length < 10)
      throw new Error(`${lesson.slug} chỉ có ${lesson.questions.length} câu`);
    if (lesson.skills.length < 2) throw new Error(`${lesson.slug} thiếu kỹ năng thứ hai`);
    if (!lesson.visual || !lesson.manipulative)
      throw new Error(`${lesson.slug} thiếu visual/manipulative`);
    if (
      lesson.objectives.some((objective) => !objective || genericObjective.test(objective.trim()))
    ) {
      throw new Error(`${lesson.slug} còn mục tiêu chung chung`);
    }
    allQuestions.push(...lesson.questions);
  }
  if (!chapter.review) throw new Error(`${chapter.slug} thiếu phần ôn tập`);
  if (chapter.review.questions.length !== 10)
    throw new Error(`${chapter.slug} review không đủ 10 câu`);
  allQuestions.push(...chapter.review.questions);
}

for (const question of allQuestions) {
  if (ids.has(question.id)) throw new Error(`Trùng ID câu hỏi: ${question.id}`);
  ids.add(question.id);
  if (!Array.isArray(question.options) || question.options.length < 2)
    throw new Error(`Câu ${question.id} thiếu lựa chọn`);
  if (new Set(question.options).size !== question.options.length)
    throw new Error(`Câu ${question.id} có lựa chọn trùng`);
  if (
    !Number.isInteger(question.correct) ||
    question.correct < 0 ||
    question.correct >= question.options.length
  ) {
    throw new Error(`Câu ${question.id} có chỉ số đáp án sai`);
  }
  for (const text of [question.prompt, question.explanation, ...question.options]) {
    if (/undefined|NaN|\[object|Infinity/.test(text))
      throw new Error(`Câu ${question.id} có nội dung lỗi: ${text}`);
  }
}

function assertCleanStrings(node, path = '') {
  if (typeof node === 'string') {
    if (node.includes('**') || node.includes('`'))
      throw new Error(`Còn ký tự Markdown thô tại ${path}`);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, index) => assertCleanStrings(item, `${path}[${index}]`));
    return;
  }
  if (node && typeof node === 'object') {
    for (const key of Object.keys(node)) assertCleanStrings(node[key], `${path}.${key}`);
  }
}
assertCleanStrings(catalog);

const examIds = new Set(catalog.periodicExams.flatMap((exam) => exam.questionIds));
for (const id of examIds) {
  if (!ids.has(id)) throw new Error(`Đề định kì tham chiếu câu hỏi không tồn tại: ${id}`);
}

await writeFile(file, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

const lessonQuestionCount = catalog.chapters.reduce(
  (total, chapter) =>
    total + chapter.lessons.reduce((sum, lesson) => sum + lesson.questions.length, 0),
  0,
);
const reviewQuestionCount = catalog.chapters.reduce(
  (total, chapter) => total + chapter.review.questions.length,
  0,
);
console.log('Đã nâng cấp Toán Lớp 5 (Sprint H7).');
console.log(`- Chủ đề: ${catalog.chapters.length}`);
console.log(
  `- Bài học: ${catalog.chapters.reduce((total, chapter) => total + chapter.lessons.length, 0)}`,
);
console.log(`- Câu hỏi bài học: ${lessonQuestionCount}`);
console.log(`- Câu hỏi ôn tập: ${reviewQuestionCount}`);
console.log(`- Tổng câu hỏi: ${lessonQuestionCount + reviewQuestionCount}`);
console.log(`- Đề định kì: ${catalog.periodicExams.length}`);
