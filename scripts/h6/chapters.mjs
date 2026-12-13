/* Cấu hình nội dung 13 chủ đề Toán Lớp 4 (Sprint H6). */

const graphData = [
  { label: 'Tổ 1', count: 18 },
  { label: 'Tổ 2', count: 14 },
  { label: 'Tổ 3', count: 20 },
  { label: 'Tổ 4', count: 12 },
];

export const chapterContent = [
  {
    objectives: [
      'Ôn tập số có năm chữ số, số chẵn và số lẻ; tìm được số lớn nhất, nhỏ nhất có năm chữ số.',
      'Tính giá trị biểu thức chứa một hoặc hai chữ và giải bài toán có ba bước tính.',
      'Vận dụng sơ đồ đoạn thẳng để giải bài toán tìm hai số khi biết tổng và hiệu.',
    ],
    skill: {
      title: 'Tổng – hiệu và biểu thức chứa chữ',
      method: 'Vẽ sơ đồ hai đoạn thẳng; thay giá trị của chữ rồi tính theo thứ tự phép tính.',
      examples: [
        {
          question: 'Tổng 90, hiệu 10. Tìm hai số.',
          solution: 'Số lớn (90 + 10) : 2 = 50; số bé (90 - 10) : 2 = 40.',
        },
        { question: 'Tính 3a + 2 với a = 5.', solution: '3 × 5 + 2 = 17.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Lấy (tổng - hiệu) : 2 làm số lớn.',
        why: 'Phần hiệu cộng thêm vào nên số lớn lớn hơn một nửa tổng.',
        fix: 'Số lớn = (tổng + hiệu) : 2.',
      },
      {
        wrong: 'Thay chữ mà quên nhân trước.',
        why: '3a nghĩa là 3 × a, phải nhân trước khi cộng.',
        fix: 'Thay rồi tính nhân trước, cộng sau.',
      },
    ],
    visuals: [
      {
        preset: 'sum-diff',
        params: { total: 90, diff: 10 },
        caption: 'Sơ đồ tổng – hiệu: số lớn bằng một nửa tổng cộng nửa hiệu.',
        alt: 'Sơ đồ hai đoạn thẳng tổng 90 hiệu 10',
      },
      {
        preset: 'number-line',
        params: { min: 0, max: 100000, value: 54321 },
        caption: 'Tia số đến 100 000 giúp ôn số năm chữ số.',
        alt: 'Tia số từ 0 đến 100000',
      },
    ],
    manipulatives: [
      {
        id: 'number-line',
        title: 'Tia số đến 100 000',
        prompt: 'Kéo thanh trượt để tìm số chẵn, số lẻ và so sánh các số.',
        initialConfig: { min: 0, max: 100000, value: 54321 },
        tasks: ['Chọn 54 321.', 'Tìm số chẵn gần nhất.', 'Tìm số lẻ gần nhất.'],
      },
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính ôn tập',
        prompt: 'Nhập biểu thức chứa chữ rồi thay số để kiểm tra.',
        initialConfig: { a: 25000, b: 42000, op: '+' },
        tasks: ['Tính tổng.', 'Đổi sang phép trừ.', 'Kiểm tra bằng máy tính nhẩm.'],
      },
    ],
    generatorIds: ['g4-sum-diff', 'g4-expression-letter', 'g4-three-step', 'g4-even-odd'],
  },
  {
    objectives: [
      'Đọc được số đo góc bằng thước đo độ từ 0° đến 180°; phân biệt góc nhọn, vuông, tù, bẹt.',
      'Đặt tâm thước đo độ trùng đỉnh góc và vạch 0° trùng cạnh góc.',
      'Nhận biết góc bẹt 180° và góc vuông 90° trong thực tế.',
    ],
    skill: {
      title: 'Đo góc bằng thước đo độ',
      method: 'Đặt tâm thước trùng đỉnh, canh 0° trùng một cạnh, đọc số đo ở cạnh còn lại.',
      examples: [
        { question: 'Góc 65° là góc gì?', solution: 'Nhỏ hơn 90° nên là góc nhọn.' },
        { question: 'Góc 90° là góc gì?', solution: 'Là góc vuông.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc số đo ở vạch 180 thay vì 0.',
        why: 'Đọc nhầm chiều thước đo độ.',
        fix: 'Luôn bắt đầu từ vạch 0 trùng cạnh góc.',
      },
      {
        wrong: 'Gọi góc 120° là góc nhọn.',
        why: '120° lớn hơn 90°.',
        fix: '90° đến 180° là góc tù.',
      },
    ],
    visuals: [
      {
        preset: 'protractor',
        params: { angle: 65 },
        caption: 'Thước đo độ đặt tâm trùng đỉnh góc và canh 0° trùng cạnh góc.',
        alt: 'Thước đo độ chỉ góc 65 độ',
      },
      {
        preset: 'shape',
        params: { sides: 4, label: 'Góc vuông 90°' },
        caption: 'Góc vuông có số đo bằng 90 độ.',
        alt: 'Minh họa góc vuông',
      },
    ],
    manipulatives: [
      {
        id: 'angle-lines',
        title: 'Thước đo độ tương tác',
        prompt: 'Xoay tia để đọc số đo từ 0° đến 180° và gọi tên góc.',
        initialConfig: { mode: 'protractor', angle: 65 },
        tasks: ['Đọc góc 65°.', 'Chỉnh góc vuông 90°.', 'Chỉnh góc tù 120°.'],
      },
    ],
    generatorIds: ['g4-angle-type'],
  },
  {
    objectives: [
      'Đọc, viết số có sáu đến chín chữ số; nhận biết lớp đơn vị, lớp nghìn và lớp triệu.',
      'Xác định giá trị của chữ số theo hàng và làm tròn số đến hàng trăm nghìn.',
      'So sánh số có nhiều chữ số và nhận biết dãy số tự nhiên.',
    ],
    skill: {
      title: 'Hàng và lớp đến trăm triệu',
      method: 'Nhóm ba chữ số thành một lớp từ phải sang trái, rồi đọc theo từng lớp.',
      examples: [
        {
          question: 'Số 5 463 210 gồm các lớp nào?',
          solution: 'Lớp triệu: 5; lớp nghìn: 463; lớp đơn vị: 210.',
        },
        { question: 'Chữ số 4 trong 54 210 có giá trị là?', solution: '40 000.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc 1 000 000 là "mười trăm nghìn".',
        why: '1 000 000 là một triệu.',
        fix: 'Nhóm lớp triệu rồi đọc.',
      },
      {
        wrong: 'Làm tròn nhầm hàng.',
        why: 'Chưa xác định chữ số đứng sau hàng cần làm tròn.',
        fix: 'Nhìn chữ số ngay sau hàng cần giữ.',
      },
    ],
    visuals: [
      {
        preset: 'place-classes',
        params: { value: 5463210 },
        caption: 'Bảng lớp triệu, lớp nghìn, lớp đơn vị của số 5 463 210.',
        alt: 'Bảng phân lớp của số 5463210',
      },
      {
        preset: 'number-line',
        params: { min: 0, max: 1000000, value: 546321 },
        caption: 'Tia số đến 1 000 000 giúp làm tròn số.',
        alt: 'Tia số từ 0 đến 1000000',
      },
    ],
    manipulatives: [
      {
        id: 'number-line',
        title: 'Tia số đến triệu',
        prompt: 'Kéo thanh trượt để làm tròn số đến hàng trăm nghìn.',
        initialConfig: { min: 0, max: 1000000, value: 546321 },
        tasks: ['Chọn 546 321.', 'Làm tròn trăm nghìn.', 'Tìm số liền trước.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Mô hình hàng triệu',
        prompt: 'Nhập số để xem các hàng trăm triệu, chục triệu, triệu trở xuống.',
        initialConfig: { value: 5463210 },
        tasks: ['Nhập 5 463 210.', 'Đọc lớp triệu.', 'Đọc giá trị chữ số 5.'],
      },
    ],
    generatorIds: ['g4-place-million', 'g4-round-hundred-thousand', 'g4-natural-sequence'],
  },
  {
    objectives: [
      'Quy đổi tấn, tạ, yến, ki-lô-gam; dm², m², mm²; giây, phút, thế kỉ.',
      'Đổi đơn vị hỗn hợp như "3 tấn 45 kg" sang ki-lô-gam.',
      'Nhận biết đơn vị giây và thế kỉ trong đời sống hằng ngày.',
    ],
    skill: {
      title: 'Quy đổi đơn vị đại lượng',
      method:
        'Nhớ hệ số bậc thang: mỗi bậc khối lượng cách nhau 10 lần, diện tích cách nhau 100 lần.',
      examples: [
        { question: '2 tấn 300 kg bằng bao nhiêu ki-lô-gam?', solution: '2 300 kg.' },
        { question: '3 m² bằng bao nhiêu dm²?', solution: '300 dm².' },
      ],
    },
    mistakes: [
      {
        wrong: '1 m² = 10 dm².',
        why: 'Cạnh gấp 10 lần thì diện tích gấp 100 lần.',
        fix: '1 m² = 100 dm².',
      },
      { wrong: '1 thế kỉ = 60 năm.', why: 'Thế kỉ khác phút và giờ.', fix: '1 thế kỉ = 100 năm.' },
    ],
    visuals: [
      {
        preset: 'unit-ladder',
        params: { chain: 'tấn → tạ → yến → kg' },
        caption: 'Bậc thang quy đổi khối lượng: mỗi bước gấp 10 lần.',
        alt: 'Thang quy đổi tấn tạ yến ki-lô-gam',
      },
      {
        preset: 'ruler',
        params: { value: 10, max: 20, unit: 'cm' },
        caption: 'Thước thẳng hỗ trợ ước lượng độ dài.',
        alt: 'Thước thẳng',
      },
    ],
    manipulatives: [
      {
        id: 'measurement-scale',
        title: 'Bậc thang quy đổi',
        prompt: 'Chọn đơn vị và đổi số đo theo bậc thang.',
        initialConfig: {
          value: 300,
          min: 0,
          max: 1000,
          step: 10,
          unit: 'kg',
          mode: 'ladder',
          chain: ['tấn', 'tạ', 'yến', 'kg'],
          label: 'Khối lượng',
        },
        tasks: ['Đổi 2 tấn ra kg.', 'Đổi 3 m² ra dm².', 'Đổi 2 phút ra giây.'],
      },
      {
        id: 'measurement-scale',
        title: 'Đo diện tích và thời gian',
        prompt: 'Kéo thanh trượt để đọc số đo diện tích hoặc thời gian.',
        initialConfig: { value: 120, min: 0, max: 360, step: 1, unit: 'giây', label: 'Thời gian' },
        tasks: ['Chọn 120 giây.', 'Đổi ra 2 phút.', 'So sánh hai số đo.'],
      },
    ],
    generatorIds: ['g4-convert-mass', 'g4-convert-area', 'g4-convert-time'],
  },
  {
    objectives: [
      'Cộng, trừ số có nhiều chữ số có nhớ, mượn và đặt tính đúng các hàng.',
      'Áp dụng tính chất giao hoán, kết hợp để tính bằng cách thuận tiện.',
      'Giải bài toán tìm hai số khi biết tổng và hiệu bằng sơ đồ đoạn thẳng.',
    ],
    skill: {
      title: 'Cộng trừ số lớn và tính thuận tiện',
      method: 'Ghép các cặp tổng thành số tròn nghìn, tròn trăm rồi cộng phần còn lại.',
      examples: [
        { question: 'Tính 125 + 875 + 300.', solution: '(125 + 875) + 300 = 1000 + 300 = 1300.' },
        { question: 'Tổng 80, hiệu 20. Tìm hai số.', solution: 'Số lớn 50, số bé 30.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đặt lệch hàng khi cộng số triệu.',
        why: 'Chưa căn thẳng các cột hàng.',
        fix: 'Viết thẳng cột từ hàng đơn vị đến trăm triệu.',
      },
      {
        wrong: 'Nhóm sai cặp tròn.',
        why: 'Chưa nhận ra hai số cộng lại thành 1000.',
        fix: 'Tìm cặp có tổng 100, 1000 trước.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 125875, b: 300125, op: '+' },
        caption: 'Đặt tính cộng số có nhiều chữ số thẳng cột.',
        alt: 'Phép cộng số lớn đặt thẳng cột',
      },
      {
        preset: 'sum-diff',
        params: { total: 80, diff: 20 },
        caption: 'Sơ đồ tổng – hiệu với tổng 80, hiệu 20.',
        alt: 'Sơ đồ tổng và hiệu',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính số lớn',
        prompt: 'Nhập số đến hàng triệu để cộng hoặc trừ.',
        initialConfig: { a: 125875, b: 300125, op: '+' },
        tasks: ['Tính tổng.', 'Đổi sang phép trừ.', 'Kiểm tra bằng ước lượng.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Gộp cặp tròn',
        prompt: 'Nhập số để thấy 10 đơn vị gộp thành 1 chục khi tính thuận tiện.',
        initialConfig: { value: 1000 },
        tasks: ['Nhập 1000.', 'Ghép 125 + 875.', 'Kiểm tra kết quả.'],
      },
    ],
    generatorIds: ['g4-add-million', 'g4-sub-million', 'g4-sum-diff', 'g4-grouping'],
  },
  {
    objectives: [
      'Nhận biết và vẽ được hai đường thẳng vuông góc, hai đường thẳng song song.',
      'Nhận biết hình bình hành (hai cặp cạnh đối song song, bằng nhau) và hình thoi (bốn cạnh bằng nhau).',
      'Phân biệt đường thẳng song song và đường thẳng vuông góc bằng dấu hiệu góc.',
    ],
    skill: {
      title: 'Vuông góc, song song, bình hành',
      method: 'Dùng ê-ke để vẽ góc vuông và dùng thước trượt song song để vẽ đường song song.',
      examples: [
        { question: 'Hai đường song song có cắt nhau không?', solution: 'Không bao giờ cắt nhau.' },
        { question: 'Hình thoi có mấy cạnh bằng nhau?', solution: 'Cả bốn cạnh.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Cho hình thoi có 2 cạnh song song.',
        why: 'Hình thoi cũng là hình bình hành đặc biệt.',
        fix: 'Hình thoi có hai cặp cạnh đối song song.',
      },
      {
        wrong: 'Vẽ song song bằng tay không thước.',
        why: 'Đường vẽ lệch sẽ cắt nhau.',
        fix: 'Trượt ê-ke dọc thước thẳng để giữ độ lệch hằng số.',
      },
    ],
    visuals: [
      {
        preset: 'parallel-perpendicular',
        params: { type: 'parallel' },
        caption: 'Hai đường thẳng song song không bao giờ gặp nhau.',
        alt: 'Hai đường thẳng song song',
      },
      {
        preset: 'parallelogram',
        params: { type: 'parallelogram' },
        caption: 'Hình bình hành có hai cặp cạnh đối song song và bằng nhau.',
        alt: 'Hình bình hành',
      },
    ],
    manipulatives: [
      {
        id: 'angle-lines',
        title: 'Ê-ke vẽ song song và vuông góc',
        prompt: 'Trượt ê-ke để vẽ đường song song hoặc kiểm tra góc vuông.',
        initialConfig: { mode: 'lines', angle: 90 },
        tasks: ['Vẽ cặp song song.', 'Kiểm tra góc vuông.', 'Quan sát độ lệch không đổi.'],
      },
      {
        id: 'angle-lines',
        title: 'Kéo đỉnh hình bình hành',
        prompt: 'Kéo độ nghiêng để tạo hình bình hành và hình thoi.',
        initialConfig: { mode: 'parallelogram', slant: 30 },
        tasks: [
          'Tạo hình bình hành.',
          'Ép bốn cạnh bằng nhau thành hình thoi.',
          'Đếm cặp cạnh song song.',
        ],
      },
    ],
    generatorIds: ['g4-angle-type'],
  },
  {
    objectives: [
      'Hệ thống kiến thức số đến lớp triệu, cộng trừ, góc, đường thẳng và đơn vị đo học kì 1.',
      'Phân loại các dạng toán hay nhầm và kiểm tra kết quả bằng ước lượng.',
      'Giải được bài toán tổng hợp một bước tính trong phạm vi đã học ở học kì 1.',
    ],
    skill: {
      title: 'Ôn tập tổng hợp học kì 1',
      method: 'Xác định dạng bài trước khi tính: số, biểu thức, hình học hay đo lường.',
      examples: [
        { question: 'Làm tròn 546 321 đến trăm nghìn.', solution: '500 000.' },
        { question: 'Góc 100° là góc gì?', solution: 'Góc tù.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Làm tròn 546 321 thành 600 000.',
        why: 'Chữ số hàng chục nghìn là 4 nên làm tròn xuống.',
        fix: 'Xem chữ số ngay sau hàng trăm nghìn.',
      },
      {
        wrong: 'Gọi góc 100° là góc vuông.',
        why: 'Vuông chỉ là 90°.',
        fix: 'Lớn hơn 90° là góc tù.',
      },
    ],
    visuals: [
      {
        preset: 'place-classes',
        params: { value: 546321 },
        caption: 'Bảng hàng giúp ôn số đến lớp triệu.',
        alt: 'Bảng phân lớp của số 546321',
      },
      {
        preset: 'parallelogram',
        params: { type: 'rhombus' },
        caption: 'Hình thoi là hình bình hành có bốn cạnh bằng nhau.',
        alt: 'Hình thoi',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Ôn đặt tính',
        prompt: 'Nhập số để ôn cộng, trừ cuối học kì.',
        initialConfig: { a: 546321, b: 123456, op: '-' },
        tasks: ['Tính 546 321 - 123 456.', 'Thử phép cộng.', 'Kiểm tra lại.'],
      },
      {
        id: 'angle-lines',
        title: 'Ôn góc và đường thẳng',
        prompt: 'Đọc góc và nhận biết cặp đường thẳng.',
        initialConfig: { mode: 'protractor', angle: 100 },
        tasks: ['Đọc 100°.', 'Chỉnh 90°.', 'Nhận biết song song.'],
      },
    ],
    generatorIds: ['g4-place-million', 'g4-angle-type', 'g4-convert-mass'],
  },
  {
    objectives: [
      'Nhân với số có một và hai chữ số; nhân nhẩm với 10, 100, 1 000; áp dụng tính chất phân phối.',
      'Chia cho số có một và hai chữ số, ước lượng thương trước khi chia.',
      'Tìm số trung bình cộng và giải bài toán rút về đơn vị.',
    ],
    skill: {
      title: 'Nhân chia hai chữ số và trung bình cộng',
      method: 'Nhân từng phần rồi cộng; chia theo các bước và kiểm tra bằng phép nhân ngược.',
      examples: [
        { question: 'Tính 234 × 12.', solution: '234 × 10 + 234 × 2 = 2340 + 468 = 2808.' },
        { question: 'Trung bình cộng của 10, 20, 30.', solution: '(10 + 20 + 30) : 3 = 20.' },
      ],
    },
    mistakes: [
      {
        wrong: '234 × 12 = 280 không nhân đủ hai phần.',
        why: 'Quên nhân với chữ số hàng chục.',
        fix: 'Tách 12 = 10 + 2 rồi cộng hai kết quả.',
      },
      {
        wrong: 'Tính trung bình cộng bằng cách cộng rồi thôi.',
        why: 'Thiếu bước chia cho số số hạng.',
        fix: 'Trung bình cộng = tổng : số lượng số hạng.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 234, b: 12, op: '×' },
        caption: 'Đặt tính nhân với số có hai chữ số từng cột.',
        alt: 'Phép nhân 234 nhân 12',
      },
      {
        preset: 'average-bars',
        params: { values: [18, 14, 20, 12] },
        caption: 'San đều các cột để thấy trung bình cộng 16.',
        alt: 'Biểu đồ cột minh họa trung bình cộng',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính nhân chia',
        prompt: 'Nhập số để nhân hoặc chia với số hai chữ số.',
        initialConfig: { a: 234, b: 12, op: '×' },
        tasks: ['Tính 234 × 12.', 'Đổi sang phép chia.', 'Kiểm tra thương.'],
      },
      {
        id: 'motion-chart',
        title: 'San đều cột trung bình cộng',
        prompt: 'Bấm san đều để các cột bằng trung bình cộng.',
        initialConfig: { mode: 'average', data: graphData },
        tasks: ['Đọc các cột.', 'Bấm san đều.', 'Đọc trung bình cộng.'],
      },
    ],
    generatorIds: [
      'g4-mul-2digit-real',
      'g4-div-2digit',
      'g4-mul-10',
      'g4-average',
      'g4-unit-rate',
      'g4-distributive',
    ],
  },
  {
    objectives: [
      'Lập được dãy số liệu và đọc được biểu đồ cột.',
      'Tính tổng, trung bình cộng từ biểu đồ cột; nhận biết số lần lặp lại của sự kiện.',
      'Ghi kết quả thử nghiệm bằng vạch kiểm đếm và bảng số liệu.',
    ],
    skill: {
      title: 'Dãy số liệu và biểu đồ cột',
      method: 'Đọc chiều cao cột tương ứng với trục số, sau đó lập bảng tổng hợp.',
      examples: [
        { question: 'Số 18 trên biểu đồ cột đọc là bao nhiêu?', solution: '18 quyển.' },
        { question: 'Trung bình cộng của các cột?', solution: 'Lấy tổng các cột chia số cột.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc nhầm cột cao nhất.',
        why: 'Chưa so chiều cao các cột.',
        fix: 'Cột cao nhất ứng với số liệu lớn nhất.',
      },
      {
        wrong: 'Tính trung bình cộng thiếu bước chia.',
        why: 'Mới cộng tổng.',
        fix: 'Chia tổng cho số cột.',
      },
    ],
    visuals: [
      {
        preset: 'bar-chart',
        params: { data: graphData },
        caption: 'Biểu đồ cột số quyển sách của bốn tổ.',
        alt: 'Biểu đồ cột số sách của bốn tổ',
      },
      {
        preset: 'probability',
        params: { tool: 'dice' },
        caption: 'Xúc xắc có các mặt từ 1 đến 6.',
        alt: 'Minh họa xúc xắc',
      },
    ],
    manipulatives: [
      {
        id: 'motion-chart',
        title: 'Biểu đồ cột tương tác',
        prompt: 'Kéo chiều cao cột để vẽ biểu đồ và đọc số liệu.',
        initialConfig: { mode: 'bar-chart', data: graphData },
        tasks: ['Tăng cột Tổ 3.', 'Đọc cột thấp nhất.', 'Tính tổng.'],
      },
      {
        id: 'motion-chart',
        title: 'Thử nghiệm lặp lại',
        prompt: 'Tung xúc xắc nhiều lần và ghi bảng kiểm đếm.',
        initialConfig: { mode: 'probability', tool: 'dice' },
        tasks: ['Tung 1 lần.', 'Tung 10 lần.', 'Đọc bảng kết quả.'],
      },
    ],
    generatorIds: ['g4-bar-chart', 'g4-probability', 'g4-average'],
  },
  {
    objectives: [
      'Hiểu khái niệm phân số a/b: tử số chỉ số phần được lấy, mẫu số chỉ tổng số phần bằng nhau.',
      'Hiểu tính chất cơ bản của phân số; rút gọn và quy đồng mẫu số các phân số.',
      'So sánh hai phân số bằng quy đồng mẫu số hoặc tử số.',
    ],
    skill: {
      title: 'Phân số và tính chất cơ bản',
      method:
        'Chia băng giấy thành các phần bằng nhau; nhân hoặc chia cả tử và mẫu với cùng một số khác 0.',
      examples: [
        { question: '1/2 bằng mấy phần tư?', solution: '2/4.' },
        { question: 'Rút gọn 6/9.', solution: '2/3.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Cộng tử với tử, mẫu với mẫu khi so sánh.',
        why: 'Chưa quy đồng về cùng mẫu.',
        fix: 'Quy đồng rồi so sánh tử số.',
      },
      {
        wrong: 'Nhân tử số mà quên mẫu số.',
        why: 'Tính chất cơ bản phải tác động cả tử và mẫu.',
        fix: 'Nhân cả tử và mẫu với cùng số.',
      },
    ],
    visuals: [
      {
        preset: 'fraction-bars',
        params: {
          fractions: [
            [1, 2],
            [2, 4],
            [3, 6],
          ],
        },
        caption: '1/2 = 2/4 = 3/6: chia càng nhỏ thì lấy càng nhiều phần.',
        alt: 'Ba thanh phân số bằng nhau 1/2 2/4 3/6',
      },
      {
        preset: 'fraction-bar',
        params: { numerator: 3, denominator: 8 },
        caption: 'Phân số 3/8: tử số 3, mẫu số 8.',
        alt: 'Thanh phân số 3 phần 8',
      },
    ],
    manipulatives: [
      {
        id: 'fraction-visualizer',
        title: 'Băng giấy phân số',
        prompt: 'Kéo tử số và mẫu số để thấy phân số thay đổi.',
        initialConfig: { mode: 'bar', numerator: 3, denominator: 8 },
        tasks: ['Chọn 3/8.', 'Đổi thành 6/16.', 'Nhận xét hai phân số.'],
      },
      {
        id: 'fraction-visualizer',
        title: 'Phân số bằng nhau',
        prompt: 'Nhân tử và mẫu với cùng số để tạo phân số bằng nhau.',
        initialConfig: { mode: 'equivalent', numerator: 1, denominator: 2, multiplier: 3 },
        tasks: ['Nhân với 2.', 'Nhân với 3.', 'Đọc các phân số bằng nhau.'],
      },
    ],
    generatorIds: [
      'g4-fraction-concept',
      'g4-fraction-equivalent',
      'g4-fraction-simplify',
      'g4-fraction-compare',
    ],
  },
  {
    objectives: [
      'Cộng, trừ phân số cùng mẫu số.',
      'Cộng, trừ phân số khác mẫu số bằng cách quy đồng mẫu số trước.',
      'Rút gọn kết quả sau khi tính.',
    ],
    skill: {
      title: 'Cộng trừ phân số',
      method: 'Cùng mẫu thì cộng, trừ tử số; khác mẫu thì quy đồng rồi mới tính.',
      examples: [
        { question: 'Tính 2/7 + 3/7.', solution: '5/7.' },
        { question: 'Tính 1/2 + 1/3.', solution: '3/6 + 2/6 = 5/6.' },
      ],
    },
    mistakes: [
      {
        wrong: '1/2 + 1/3 = 2/5.',
        why: 'Cộng cả tử lẫn mẫu mà chưa quy đồng.',
        fix: 'Quy đồng: 3/6 + 2/6 = 5/6.',
      },
      {
        wrong: 'Quên rút gọn kết quả.',
        why: 'Phân số chưa tối giản.',
        fix: 'Chia cả tử và mẫu cho ước chung lớn nhất.',
      },
    ],
    visuals: [
      {
        preset: 'fraction-bars',
        params: {
          fractions: [
            [1, 2],
            [1, 3],
          ],
        },
        caption: 'Quy đồng 1/2 và 1/3 về mẫu 6 rồi gộp phần tô màu.',
        alt: 'Hai thanh phân số 1/2 và 1/3',
      },
      {
        preset: 'fraction-bar',
        params: { numerator: 5, denominator: 6 },
        caption: 'Kết quả 1/2 + 1/3 = 5/6.',
        alt: 'Thanh phân số 5 phần 6',
      },
    ],
    manipulatives: [
      {
        id: 'fraction-visualizer',
        title: 'Gộp và bớt phần tô màu',
        prompt: 'Quan sát hai thanh đã quy đồng mẫu để gộp hoặc bớt.',
        initialConfig: {
          mode: 'compare',
          numerator: 1,
          denominator: 2,
          numerator2: 1,
          denominator2: 3,
        },
        tasks: ['Quy đồng mẫu 6.', 'Gộp hai thanh.', 'Đọc kết quả 5/6.'],
      },
      {
        id: 'fraction-visualizer',
        title: 'Quy đồng mẫu số',
        prompt: 'Nhân tử và mẫu để hai phân số có cùng mẫu số.',
        initialConfig: { mode: 'equivalent', numerator: 1, denominator: 3, multiplier: 2 },
        tasks: ['Quy đồng 1/3.', 'So sánh với 1/2.', 'Kiểm tra mẫu chung.'],
      },
    ],
    generatorIds: ['g4-fraction-addsub', 'g4-fraction-add-diff', 'g4-fraction-simplify'],
  },
  {
    objectives: [
      'Nhân phân số: nhân tử số với tử số, mẫu số với mẫu số.',
      'Chia phân số: nhân với phân số đảo ngược.',
      'Tìm phân số của một số cho trước.',
    ],
    skill: {
      title: 'Nhân chia phân số và phân số của một số',
      method:
        'Dùng lưới chữ nhật chồng lớp để minh họa phép nhân; chia cho phân số tức nhân nghịch đảo.',
      examples: [
        { question: 'Tính 2/3 × 3/4.', solution: '6/12 = 1/2.' },
        { question: 'Tìm 3/4 của 20.', solution: '20 : 4 × 3 = 15.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Nhân tử với tử mà cộng mẫu.',
        why: 'Phép nhân phân số nhân cả tử lẫn mẫu.',
        fix: '2/3 × 3/4 = (2×3)/(3×4) = 1/2.',
      },
      {
        wrong: 'Chia phân số mà không đảo ngược.',
        why: 'Chia cho phân số phải nhân nghịch đảo.',
        fix: 'a/b : c/d = a/b × d/c.',
      },
    ],
    visuals: [
      {
        preset: 'fraction-grid',
        params: { numerator: 2, denominator: 3, numerator2: 3, denominator2: 4 },
        caption: 'Lưới chồng lớp minh họa 2/3 × 3/4 = 1/2.',
        alt: 'Lưới nhân phân số 2/3 nhân 3/4',
      },
      {
        preset: 'fraction-bar',
        params: { numerator: 3, denominator: 4 },
        caption: 'Tìm 3/4 của một đoạn thẳng.',
        alt: 'Thanh phân số 3 phần 4',
      },
    ],
    manipulatives: [
      {
        id: 'fraction-visualizer',
        title: 'Lưới nhân phân số',
        prompt: 'Chồng hai lớp chia để thấy phần giao nhau của hai phân số.',
        initialConfig: {
          mode: 'multiply',
          numerator: 2,
          denominator: 3,
          numerator2: 3,
          denominator2: 4,
        },
        tasks: ['Chồng 2/3 và 3/4.', 'Đếm ô giao.', 'Đọc kết quả rút gọn.'],
      },
      {
        id: 'fraction-visualizer',
        title: 'Tìm phân số của một số',
        prompt: 'Chọn phân số và số để chia đoạn thẳng thành các phần bằng nhau.',
        initialConfig: { mode: 'of-number', numerator: 3, denominator: 4, total: 20 },
        tasks: ['Chia 20 thành 4 phần.', 'Lấy 3 phần.', 'Đọc kết quả 15.'],
      },
    ],
    generatorIds: ['g4-fraction-muldiv', 'g4-fraction-of-number'],
  },
  {
    objectives: [
      'Hệ thống số tự nhiên, bốn phép tính, phân số, hình học, đo lường và thống kê cuối năm Lớp 4.',
      'Vận dụng giải bài toán tổng hợp và tự kiểm tra kết quả.',
      'Tự nhận ra và sửa lỗi thường gặp ở phân số, biểu đồ và đo lường.',
    ],
    skill: {
      title: 'Vận dụng tổng hợp cuối năm Lớp 4',
      method:
        'Xác định dạng toán, viết sơ đồ đoạn thẳng khi cần và kiểm tra lại bằng phép tính ngược.',
      examples: [
        { question: 'Tìm 2/5 của 35 mét.', solution: '14 mét.' },
        { question: 'Tổng 120, hiệu 40. Tìm hai số.', solution: 'Số lớn 80, số bé 40.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Chọn sai phép tính phân số.',
        why: 'Chưa phân biệt thêm, bớt, nhân, chia.',
        fix: 'Đọc kĩ yêu cầu và viết sơ đồ.',
      },
      {
        wrong: 'Không rút gọn phân số cuối cùng.',
        why: 'Thiếu bước kiểm tra ước chung.',
        fix: 'Rút gọn mọi kết quả phân số.',
      },
    ],
    visuals: [
      {
        preset: 'fraction-bars',
        params: {
          fractions: [
            [2, 3],
            [1, 4],
          ],
        },
        caption: 'Ôn so sánh và tính phân số trên thanh quy đồng.',
        alt: 'Hai thanh phân số 2/3 và 1/4',
      },
      {
        preset: 'bar-chart',
        params: { data: graphData },
        caption: 'Ôn đọc biểu đồ cột và trung bình cộng.',
        alt: 'Biểu đồ cột bốn tổ',
      },
    ],
    manipulatives: [
      {
        id: 'fraction-visualizer',
        title: 'Ôn phân số tổng hợp',
        prompt: 'Thay đổi tử và mẫu để ôn tính chất và phép tính phân số.',
        initialConfig: {
          mode: 'compare',
          numerator: 2,
          denominator: 3,
          numerator2: 1,
          denominator2: 4,
        },
        tasks: ['So sánh hai phân số.', 'Quy đồng.', 'Tính tổng.'],
      },
      {
        id: 'vertical-arithmetic',
        title: 'Ôn bốn phép tính',
        prompt: 'Nhập số để ôn nhân, chia số lớn.',
        initialConfig: { a: 234, b: 12, op: '×' },
        tasks: ['Tính 234 × 12.', 'Đổi phép chia.', 'Kiểm tra kết quả.'],
      },
    ],
    generatorIds: ['g4-fraction-addsub', 'g4-fraction-muldiv', 'g4-sum-diff', 'g4-bar-chart'],
  },
];
