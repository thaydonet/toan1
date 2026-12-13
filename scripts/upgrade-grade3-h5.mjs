import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chapterContent } from './h5/chapters.mjs';
import { chapterPools } from './h5/pools.mjs';
import { deepClean, makeRng, toQuestion } from './h5/helpers.mjs';

const root = resolve(import.meta.dirname, '..');
const file = resolve(root, 'apps/web/src/data/hoc-toan/math3.json');
const catalog = deepClean(JSON.parse(await readFile(file, 'utf8')));

if (catalog.grade !== 3) throw new Error('File không phải Toán Lớp 3');
if (catalog.chapters.length !== 16)
  throw new Error(`Số chủ đề không khớp: ${catalog.chapters.length}`);
if (chapterContent.length !== 16 || chapterPools.length !== 16)
  throw new Error('Thiếu cấu hình chủ đề');

const genericObjective = /^(?:Nắm vững|Hiểu rõ) kiến thức trọng tâm bài/;

catalog.version = 2;
catalog.chapters.forEach((chapter, chapterIndex) => {
  const content = chapterContent[chapterIndex];
  const pool = chapterPools[chapterIndex];
  if (!pool.length) throw new Error(`Chủ đề ${chapter.slug} thiếu kho câu hỏi`);

  chapter.lessons.forEach((lesson, lessonIndex) => {
    lesson.ageBand = 'middle';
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
    ageBand: 'middle',
    slug: `${chapter.slug}-review`,
    title: `Ôn tập ${chapter.title}`,
    number: 0,
    prerequisites: `Em đã hoàn thành các bài trong chủ đề ${chapter.title}.`,
    objectives: [...content.objectives],
    duration: 20,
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
      'Đặt ê-ke vào các góc của bàn, quyển vở để kiểm tra góc vuông.',
      'Dùng compa quay đường tròn tâm O với bán kính 3 cm và 5 cm, sau đó nối đường kính.',
      'Vẽ hình vuông, hình chữ nhật và trang trí thành hoa văn từ hình tròn.',
    ],
    deliverable: 'Trang vẽ góc vuông, đường tròn bán kính 3 cm và 5 cm, cùng hoa văn trang trí.',
    manipulative: {
      id: 'angle-lines',
      title: 'Ê-ke và compa tương tác',
      prompt: 'Chọn góc để kiểm tra bằng ê-ke, sau đó quan sát đường tròn và đường kính.',
      initialConfig: { angle: 90 },
      tasks: ['Kiểm tra góc 90°.', 'Thử góc 60°.', 'Đọc bán kính và đường kính.'],
    },
  },
  {
    steps: [
      'Đo bề dày quyển sách bằng vạch mi-li-mét trên thước.',
      'Đọc khối lượng ghi trên vỏ gói bánh theo gam và thể tích hộp sữa theo mi-li-lít.',
      'Đọc nhiệt độ ngoài trời theo độ C và ghi vào phiếu.',
    ],
    deliverable: 'Phiếu ghi số đo thực tế theo mm, g, ml và °C kèm nhận xét.',
    manipulative: {
      id: 'measurement-scale',
      title: 'Đo mm, g, ml và °C',
      prompt: 'Chọn đơn vị và kéo thanh trượt để đọc số đo.',
      initialConfig: {
        value: 25,
        min: -10,
        max: 45,
        step: 1,
        unit: '°C',
        mode: 'thermometer',
        label: 'Nhiệt độ',
      },
      tasks: ['Đọc 25 °C.', 'Đổi sang mm.', 'Ghi số đo vào phiếu.'],
    },
  },
  {
    steps: [
      'Đo chiều dài, chiều rộng tấm bìa hình chữ nhật theo xăng-ti-mét.',
      'Trên lưới ô vuông 1 cm², đếm số ô để tìm diện tích và cộng các cạnh để tìm chu vi.',
      'So sánh diện tích tấm bìa hình chữ nhật với tấm bìa hình vuông có cùng chu vi.',
    ],
    deliverable: 'Bảng tính chu vi (cm) và diện tích (cm²) của hai tấm bìa kèm nhận xét.',
    manipulative: {
      id: 'geometry-area',
      title: 'Lưới ô vuông tính P và S',
      prompt: 'Kéo kích thước để xem chu vi và diện tích thay đổi thế nào.',
      initialConfig: { mode: 'grid', length: 8, width: 5 },
      tasks: ['Xếp hình 8 × 5.', 'Đọc diện tích.', 'Đọc chu vi và so sánh.'],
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
    slug: 'lop-3-giua-hoc-ki-1',
    title: 'Đề ôn Giữa học kì 1',
    scope: 'Chủ đề 1 – 4: Ôn tập, bảng nhân chia 3 – 9, hình học, nhân chia trong phạm vi 100',
    duration: 35,
    questionIds: pickExamQuestionIds([0, 1, 2, 3]),
  },
  {
    slug: 'lop-3-cuoi-hoc-ki-1',
    title: 'Đề ôn Cuối học kì 1',
    scope: 'Chủ đề 1 – 7: Số đến 1 000, bốn phép tính, đơn vị đo và ôn tập học kì 1',
    duration: 40,
    questionIds: pickExamQuestionIds([0, 1, 2, 3, 4, 5, 6]),
  },
  {
    slug: 'lop-3-giua-hoc-ki-2',
    title: 'Đề ôn Giữa học kì 2',
    scope: 'Chủ đề 8 – 11: Số đến 10 000, chu vi – diện tích, bốn phép tính, số đến 100 000',
    duration: 40,
    questionIds: pickExamQuestionIds([7, 8, 9, 10]),
  },
  {
    slug: 'lop-3-cuoi-nam',
    title: 'Đề ôn Cuối năm',
    scope: 'Chủ đề 8 – 16: Số lớn, bốn phép tính, hình học, đo lường, thống kê và ôn tập cuối năm',
    duration: 45,
    questionIds: pickExamQuestionIds([7, 8, 9, 10, 11, 12, 13, 14, 15]),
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
  for (const text of [question.prompt, question.explanation, ...question.options]) {
    if (/undefined|NaN|\[object/.test(text))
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
console.log('Đã nâng cấp Toán Lớp 3 (Sprint H5).');
console.log(`- Chủ đề: ${catalog.chapters.length}`);
console.log(
  `- Bài học: ${catalog.chapters.reduce((total, chapter) => total + chapter.lessons.length, 0)}`,
);
console.log(`- Câu hỏi bài học: ${lessonQuestionCount}`);
console.log(`- Câu hỏi ôn tập: ${reviewQuestionCount}`);
console.log(`- Tổng câu hỏi: ${lessonQuestionCount + reviewQuestionCount}`);
console.log(`- Đề định kì: ${catalog.periodicExams.length}`);
