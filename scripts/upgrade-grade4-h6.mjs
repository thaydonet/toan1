import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chapterContent } from './h6/chapters.mjs';
import { chapterPools } from './h6/pools.mjs';
import { deepClean, makeRng, toQuestion } from './h6/helpers.mjs';

const root = resolve(import.meta.dirname, '..');
const file = resolve(root, 'apps/web/src/data/hoc-toan/math4.json');
const catalog = deepClean(JSON.parse(await readFile(file, 'utf8')));

if (catalog.grade !== 4) throw new Error('File không phải Toán Lớp 4');
if (catalog.chapters.length !== 13)
  throw new Error(`Số chủ đề không khớp: ${catalog.chapters.length}`);
if (chapterContent.length !== 13 || chapterPools.length !== 13)
  throw new Error('Thiếu cấu hình chủ đề');

const genericObjective = /^(?:Nắm vững|Hiểu rõ) kiến thức trọng tâm bài/;

/* Sửa các đề phân số gốc bị vỡ dấu LaTeX (thừa $, \\frac nằm ngoài $...$). */
const promptRepairs = {
  'lop-4-bai-55-tinh-chat-co-ban-cua-phan-so-q2':
    'Điền số thích hợp vào chỗ chấm: $\\frac{2}{5} = \\frac{\\dots}{15}$',
  'lop-4-bai-55-tinh-chat-co-ban-cua-phan-so-q3':
    'Điền số thích hợp vào chỗ chấm: $\\frac{16}{24} = \\frac{2}{\\dots}$',
  'lop-4-bai-59-luyen-tap-chung-q4': 'Tìm $x$ biết $\\frac{x}{15} = \\frac{2}{3}$:',
  'lop-4-bai-60-phep-cong-phan-so-q4': 'Tính: $1 + \\frac{2}{5} = ?$',
  'lop-4-bai-61-phep-tru-phan-so-q3': 'Tính: $1 - \\frac{3}{7} = ?$',
  'lop-4-bai-62-luyen-tap-chung-q2': 'Tìm $x$ biết $x - \\frac{1}{4} = \\frac{3}{8}$:',
  'lop-4-bai-63-phep-nhan-phan-so-q3': 'Tính: $5 \\times \\frac{3}{10} = ?$',
  'lop-4-bai-64-phep-chia-phan-so-q4': 'Tính: $2 : \\frac{1}{4} = ?$',
  'lop-4-bai-66-luyen-tap-chung-q3': 'Tìm $x$: $x \\times \\frac{2}{5} = \\frac{4}{15}$.',
};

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
      'Dùng thước đo độ đặt tâm trùng đỉnh để đo góc kéo, cánh cửa và ê-ke; ghi số đo vào phiếu.',
      'Phân loại các góc đo được: góc nhọn nhỏ hơn 90°, góc vuông bằng 90°, góc tù lớn hơn 90°.',
      'Dùng thước và ê-ke trượt để vẽ một cặp đường thẳng song song và một cặp vuông góc.',
    ],
    deliverable: 'Phiếu đo góc đã phân loại kèm hình vẽ hai đường thẳng song song, vuông góc.',
    manipulative: {
      id: 'angle-lines',
      title: 'Đo góc và vẽ đường thẳng',
      prompt: 'Đo góc bằng thước đo độ rồi chuyển sang chế độ vẽ đường song song, vuông góc.',
      initialConfig: { mode: 'protractor', angle: 90 },
      tasks: ['Đo một góc bất kì.', 'Vẽ cặp song song.', 'Kiểm tra góc vuông.'],
    },
  },
  {
    steps: [
      'Quan sát cân nặng nông sản tính theo yến, tạ, tấn và quy đổi sang ki-lô-gam bằng bậc thang.',
      'Đo diện tích mặt bàn theo đề-xi-mét vuông và mét vuông, đổi đơn vị diện tích.',
      'Tính số giây trong 5 phút và xác định năm hiện tại thuộc thế kỉ nào.',
    ],
    deliverable: 'Bảng quy đổi đơn vị khối lượng, diện tích, thời gian kèm ví dụ thực tế.',
    manipulative: {
      id: 'measurement-scale',
      title: 'Bậc thang quy đổi đại lượng',
      prompt: 'Chọn số đo và quy đổi theo bậc thang khối lượng, diện tích hoặc thời gian.',
      initialConfig: {
        value: 300,
        min: 0,
        max: 1000,
        step: 10,
        unit: 'kg',
        mode: 'ladder',
        chain: ['tấn', 'tạ', 'yến', 'kg'],
        label: 'Số đo',
      },
      tasks: ['Đổi 2 tấn ra kg.', 'Đổi 3 m² ra dm².', 'Đổi 5 phút ra giây.'],
    },
  },
  {
    steps: [
      'Thu thập số liệu sách đọc trong tháng của bốn tổ và ghi vào bảng số liệu.',
      'Vẽ biểu đồ cột biểu diễn số sách của từng tổ; tính tổng và trung bình cộng.',
      'Tính phân số chỉ số sách của Tổ 1 so với cả lớp.',
    ],
    deliverable: 'Biểu đồ cột hoàn chỉnh kèm trung bình cộng và phân số của Tổ 1.',
    manipulative: {
      id: 'motion-chart',
      title: 'Biểu đồ cột và trung bình cộng',
      prompt: 'Kéo chiều cao các cột để lập biểu đồ, sau đó tính trung bình cộng.',
      initialConfig: {
        mode: 'bar-chart',
        data: [
          { label: 'Tổ 1', count: 18 },
          { label: 'Tổ 2', count: 14 },
          { label: 'Tổ 3', count: 20 },
          { label: 'Tổ 4', count: 12 },
        ],
      },
      tasks: ['Đọc cột cao nhất.', 'Tính tổng.', 'Tính trung bình cộng.'],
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
    slug: 'lop-4-giua-hoc-ki-1',
    title: 'Đề ôn Giữa học kì 1',
    scope: 'Chủ đề 1 – 4: Ôn tập, góc, số có nhiều chữ số, đơn vị đo đại lượng',
    duration: 35,
    questionIds: pickExamQuestionIds([0, 1, 2, 3]),
  },
  {
    slug: 'lop-4-cuoi-hoc-ki-1',
    title: 'Đề ôn Cuối học kì 1',
    scope: 'Chủ đề 1 – 7: Số lớn, cộng trừ, hình học đường thẳng và ôn tập học kì 1',
    duration: 40,
    questionIds: pickExamQuestionIds([0, 1, 2, 3, 4, 5, 6]),
  },
  {
    slug: 'lop-4-giua-hoc-ki-2',
    title: 'Đề ôn Giữa học kì 2',
    scope: 'Chủ đề 8 – 10: Nhân chia, thống kê và khái niệm phân số',
    duration: 40,
    questionIds: pickExamQuestionIds([7, 8, 9]),
  },
  {
    slug: 'lop-4-cuoi-nam',
    title: 'Đề ôn Cuối năm',
    scope: 'Chủ đề 8 – 13: Bốn phép tính, phân số, hình học, đo lường và ôn tập cuối năm',
    duration: 45,
    questionIds: pickExamQuestionIds([7, 8, 9, 10, 11, 12]),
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
console.log('Đã nâng cấp Toán Lớp 4 (Sprint H6).');
console.log(`- Chủ đề: ${catalog.chapters.length}`);
console.log(
  `- Bài học: ${catalog.chapters.reduce((total, chapter) => total + chapter.lessons.length, 0)}`,
);
console.log(`- Câu hỏi bài học: ${lessonQuestionCount}`);
console.log(`- Câu hỏi ôn tập: ${reviewQuestionCount}`);
console.log(`- Tổng câu hỏi: ${lessonQuestionCount + reviewQuestionCount}`);
console.log(`- Đề định kì: ${catalog.periodicExams.length}`);
