import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chapterContent } from './h4/chapters.mjs';
import { deepClean, makeRng, toQuestion } from './h4/helpers.mjs';

const root = resolve(import.meta.dirname, '..');
const file = resolve(root, 'apps/web/src/data/hoc-toan/math2.json');
const catalog = deepClean(JSON.parse(await readFile(file, 'utf8')));

if (catalog.grade !== 2) throw new Error('File không phải Toán Lớp 2');
if (catalog.chapters.length !== 14)
  throw new Error(`Số chủ đề không khớp: ${catalog.chapters.length}`);
if (chapterContent.length !== 14) throw new Error('Thiếu cấu hình chủ đề');

const genericObjective = /^(?:Nắm vững|Hiểu rõ) kiến thức trọng tâm bài/;

catalog.version = 2;
catalog.chapters.forEach((chapter, chapterIndex) => {
  const content = chapterContent[chapterIndex];
  chapter.lessons.forEach((lesson, lessonIndex) => {
    lesson.ageBand = 'early';
    lesson.objectives = [...content.objectives];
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
      content.objectives[0],
      content.objectives[1],
      `Luyện tập ${lesson.title.toLocaleLowerCase('vi')} bằng hình ảnh và học cụ tương tác.`,
    ];
    lesson.ttsSummary = `${lesson.title}. ${content.objectives.join(' ')}`;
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
    lesson.questions.forEach((question, questionIndex) => {
      question.skillId = questionIndex % 2 === 0 ? firstSkillId : secondSkillId;
      question.role = questionIndex < 3 ? 'practice' : 'check';
      question.difficulty = ['basic', 'standard', 'challenge'][questionIndex % 3];
      question.questionType = 'mcq';
    });

    const pool = content.pool;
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
          index < 4 ? 'practice' : 'check',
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
    ageBand: 'early',
    slug: `${chapter.slug}-review`,
    title: `Ôn tập ${chapter.title}`,
    number: 0,
    prerequisites: `Em đã hoàn thành các bài trong chủ đề ${chapter.title}.`,
    objectives: [...content.objectives],
    duration: 15,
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
      'Kéo thanh trượt trên cân để chọn khối lượng của cặp sách, hộp sữa rồi đọc số đo theo ki-lô-gam.',
      'Dùng ca đong 1 lít để đong nước vào chai, bình và ghi lại số lít.',
      'So sánh hai số đo: vật nào nặng hơn, bình nào chứa nhiều nước hơn.',
    ],
    deliverable:
      'Bảng ghi số đo kg và l của 4 đồ vật, kèm câu so sánh nặng hơn – nhẹ hơn, nhiều hơn – ít hơn.',
    manipulative: {
      id: 'measurement-scale',
      title: 'Cân và ca đong tương tác',
      prompt: 'Kéo thanh trượt để cân đồ vật hoặc đong nước.',
      initialConfig: { value: 3, min: 0, max: 10, unit: 'kg', label: 'Khối lượng / dung tích' },
      tasks: ['Cân cặp sách.', 'Đong 2 l nước.', 'Ghi lại và so sánh hai số đo.'],
    },
  },
  {
    steps: [
      'Kéo kim giờ, kim phút để chỉ giờ đi học, ăn trưa, vui chơi và đi ngủ.',
      'Đọc giờ theo cả đồng hồ kim và đồng hồ điện tử (12 giờ và 24 giờ).',
      'Đánh dấu các ngày cuối tuần trên tờ lịch tháng và tính số ngày từ thứ Hai đến thứ Sáu.',
    ],
    deliverable: 'Thời khóa biểu một ngày kèm giờ 12 giờ và 24 giờ, cùng lịch tuần của em.',
    manipulative: {
      id: 'clock-calendar',
      title: 'Đồng hồ và lịch tương tác',
      prompt: 'Kéo kim giờ, kim phút để lập thời khóa biểu một ngày.',
      initialConfig: { hour: 7, minute: 30 },
      tasks: ['Chỉnh 7 giờ 30 phút.', 'Đổi sang 19 giờ 30 phút.', 'Đọc lại thời khóa biểu.'],
    },
  },
  {
    steps: [
      'Hỏi 10 bạn về loại quả yêu thích (xoài, táo, chuối, cam) và ghi kết quả vào bảng kiểm đếm.',
      'Bấm thêm, bớt trên biểu đồ tranh để biểu diễn số bạn chọn từng loại quả.',
      'Đọc biểu đồ và trả lời: loại quả nào được nhiều bạn thích nhất, hơn kém bao nhiêu bạn.',
    ],
    deliverable: 'Bảng kiểm đếm và biểu đồ tranh hoàn chỉnh kèm nhận xét.',
    manipulative: {
      id: 'motion-chart',
      title: 'Biểu đồ tranh tương tác',
      prompt: 'Bấm thêm hoặc bớt để lập biểu đồ tranh.',
      initialConfig: {
        mode: 'chart',
        data: [
          { label: 'Xoài', count: 6 },
          { label: 'Táo', count: 4 },
          { label: 'Chuối', count: 5 },
        ],
      },
      tasks: ['Tăng số xoài lên 7.', 'Đọc số táo.', 'So sánh xoài và táo.'],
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
    slug: 'lop-2-giua-hoc-ki-1',
    title: 'Đề ôn Giữa học kì 1',
    scope: 'Chủ đề 1 – 3: Số đến 100, cộng trừ trong phạm vi 20, khối lượng và dung tích',
    duration: 35,
    questionIds: pickExamQuestionIds([0, 1, 2]),
  },
  {
    slug: 'lop-2-cuoi-hoc-ki-1',
    title: 'Đề ôn Cuối học kì 1',
    scope: 'Chủ đề 1 – 7: Số, bốn phép tính trong phạm vi 100, hình phẳng, đo lường, thời gian',
    duration: 40,
    questionIds: pickExamQuestionIds([0, 1, 2, 3, 4, 5, 6]),
  },
  {
    slug: 'lop-2-giua-hoc-ki-2',
    title: 'Đề ôn Giữa học kì 2',
    scope: 'Chủ đề 8 – 11: Nhân chia, hình khối, số đến 1 000, độ dài và tiền Việt Nam',
    duration: 40,
    questionIds: pickExamQuestionIds([7, 8, 9, 10]),
  },
  {
    slug: 'lop-2-cuoi-nam',
    title: 'Đề ôn Cuối năm',
    scope: 'Chủ đề 8 – 14: Nhân chia, số đến 1 000, cộng trừ 1 000, thống kê và ôn tập tổng hợp',
    duration: 45,
    questionIds: pickExamQuestionIds([7, 8, 9, 10, 11, 12, 13]),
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
    if (lesson.objectives.some((objective) => genericObjective.test(objective.trim()))) {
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

console.log('Đã nâng cấp Toán Lớp 2 (Sprint H4).');
console.log(`- Chủ đề: ${catalog.chapters.length}`);
console.log(
  `- Bài học: ${catalog.chapters.reduce((total, chapter) => total + chapter.lessons.length, 0)}`,
);
console.log(`- Câu hỏi bài học: ${lessonQuestionCount}`);
console.log(`- Câu hỏi ôn tập: ${reviewQuestionCount}`);
console.log(`- Tổng câu hỏi: ${lessonQuestionCount + reviewQuestionCount}`);
console.log(`- Đề định kì: ${catalog.periodicExams.length}`);
