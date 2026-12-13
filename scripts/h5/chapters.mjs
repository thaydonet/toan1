/* Cấu hình nội dung 16 chủ đề Toán Lớp 3 (Sprint H5). */

const graphData = [
  { label: 'Xoài', count: 7 },
  { label: 'Táo', count: 4 },
  { label: 'Chuối', count: 6 },
  { label: 'Cam', count: 3 },
];

export const chapterContent = [
  {
    objectives: [
      'Đọc, viết và phân tích số có ba chữ số thành trăm, chục, đơn vị; so sánh các số đến 1 000.',
      'Cộng, trừ trong phạm vi 1 000 và tìm thành phần chưa biết trong phép tính.',
      'Giải bài toán hơn, kém nhau và gấp một số lên một số lần.',
    ],
    skill: {
      title: 'Ôn số và phép tính đến 1 000',
      method:
        'Phân tích số theo hàng, đặt tính thẳng cột và dùng phép tính ngược để tìm số chưa biết.',
      examples: [
        { question: 'Viết 704 thành tổng.', solution: '704 = 700 + 4.' },
        { question: 'Tìm x: x + 120 = 500.', solution: 'x = 500 - 120 = 380.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Viết 704 = 700 + 4 + 0.',
        why: 'Chữ số 0 ở hàng chục không cần viết trong tổng.',
        fix: 'Viết 704 = 700 + 4.',
      },
      {
        wrong: 'Tìm x bằng cách cộng tổng với số hạng đã biết.',
        why: 'Muốn tìm số hạng phải lấy tổng trừ đi số hạng kia.',
        fix: 'x = tổng - số hạng đã biết.',
      },
    ],
    visuals: [
      {
        preset: 'number-line',
        params: { min: 0, max: 1000, value: 704 },
        caption: 'Tia số 0 – 1 000 giúp em so sánh và làm tròn số.',
        alt: 'Tia số từ 0 đến 1000 có đánh dấu 704',
      },
      {
        preset: 'place-value',
        params: { value: 704 },
        caption: 'Số 704 gồm 7 trăm, 0 chục và 4 đơn vị.',
        alt: 'Mô hình trăm, chục, đơn vị của số 704',
      },
    ],
    manipulatives: [
      {
        id: 'number-line',
        title: 'Tia số 0 – 1 000',
        prompt: 'Kéo thanh trượt để tìm vị trí và số liền trước, liền sau.',
        initialConfig: { min: 0, max: 1000, value: 704 },
        tasks: ['Chọn 704.', 'Tìm số liền trước.', 'Tìm số liền sau.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Trăm, chục, đơn vị',
        prompt: 'Nhập số để xem các tấm trăm, thanh chục và ô đơn vị.',
        initialConfig: { value: 704 },
        tasks: ['Nhập 704.', 'Đọc số chục.', 'Đổi chục và đơn vị.'],
      },
    ],
    generatorIds: ['g3-add-1000', 'g3-sub-1000'],
  },
  {
    objectives: [
      'Thuộc bảng nhân và bảng chia các số 3, 4, 6, 7, 8, 9.',
      'Hiểu liên hệ giữa phép nhân và phép chia để tìm thương hoặc thừa số chưa biết.',
      'Giải được bài toán gấp mấy lần, giảm đi mấy lần và một phần mấy.',
    ],
    skill: {
      title: 'Bảng nhân, bảng chia 3 – 9',
      method: 'Dùng tính chất giao hoán và bảng nhân để suy ra phép chia tương ứng.',
      examples: [
        { question: 'Tính 7 × 8.', solution: '7 × 8 = 56.' },
        { question: 'Tính 56 : 8.', solution: 'Vì 7 × 8 = 56 nên 56 : 8 = 7.' },
      ],
    },
    mistakes: [
      { wrong: '7 × 8 = 54', why: 'Nhầm ở bảng nhân 7.', fix: 'Nhẩm lại: 7 × 8 = 56, 56 : 8 = 7.' },
      {
        wrong: 'Lấy 56 : 8 = 8.',
        why: 'Chưa đối chiếu với phép nhân tương ứng.',
        fix: 'Nghĩ đến 7 × 8 = 56 nên thương là 7.',
      },
    ],
    visuals: [
      {
        preset: 'multiplication-table',
        params: { factor: 6 },
        caption: 'Bảng nhân 6: bấm ô để đọc phép tính và phép chia tương ứng.',
        alt: 'Bảng nhân số 6',
      },
      {
        preset: 'array',
        params: { rows: 6, cols: 7 },
        caption: 'Mảng 6 hàng × 7 cột biểu diễn 6 × 7 = 42.',
        alt: 'Mảng chấm 6 hàng 7 cột',
      },
    ],
    manipulatives: [
      {
        id: 'multiplication-array',
        title: 'Bảng cửu chương tương tác',
        prompt: 'Bấm một ô trong bảng để xem phép nhân và phép chia tương ứng.',
        initialConfig: { mode: 'table', factor: 6 },
        tasks: ['Mở bảng nhân 6.', 'Bấm ô 6 × 7.', 'Đọc phép chia 42 : 6.'],
      },
      {
        id: 'counting-board',
        title: 'Nhóm và chia đều',
        prompt: 'Xếp chấm thành các nhóm bằng nhau để thấy bản chất phép nhân, chia.',
        initialConfig: { count: 12, max: 20 },
        tasks: ['Xếp 12 chấm.', 'Chia thành 3 nhóm.', 'Đọc phép chia 12 : 3.'],
      },
    ],
    generatorIds: [
      'g3-mul-3',
      'g3-mul-4',
      'g3-mul-6',
      'g3-mul-7',
      'g3-mul-8',
      'g3-mul-9',
      'g3-div-3',
      'g3-div-4',
      'g3-div-6',
      'g3-div-7',
      'g3-div-8',
      'g3-div-9',
    ],
  },
  {
    objectives: [
      'Tìm trung điểm của đoạn thẳng và phân biệt góc vuông, góc nhọn, góc tù, góc bẹt.',
      'Xác định tâm, bán kính, đường kính của hình tròn; tính đường kính = 2 × bán kính.',
      'Đếm được đỉnh, cạnh, mặt của khối lập phương và khối hộp chữ nhật.',
    ],
    skill: {
      title: 'Hình phẳng và hình khối',
      method: 'Quan sát dùng ê-ke, compa và đếm số cạnh, đỉnh, mặt theo quy luật.',
      examples: [
        { question: 'Bán kính 5 cm thì đường kính là bao nhiêu?', solution: '5 × 2 = 10 cm.' },
        { question: 'Khối lập phương có mấy mặt?', solution: 'Có 6 mặt vuông bằng nhau.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đường kính bằng bán kính.',
        why: 'Đường kính đi qua tâm và gấp đôi bán kính.',
        fix: 'Đường kính = 2 × bán kính.',
      },
      {
        wrong: 'Cho khối hộp chữ nhật có 6 cạnh.',
        why: '6 là số mặt, còn số cạnh là 12.',
        fix: 'Khối hộp chữ nhật có 6 mặt, 12 cạnh, 8 đỉnh.',
      },
    ],
    visuals: [
      {
        preset: 'shape',
        params: { sides: 4, label: 'Hình vuông: 4 cạnh bằng nhau' },
        caption: 'Hình vuông có 4 cạnh bằng nhau và 4 góc vuông.',
        alt: 'Hình vuông',
      },
      {
        preset: 'solid',
        params: { type: 'cube' },
        caption: 'Khối lập phương có 6 mặt, 12 cạnh, 8 đỉnh.',
        alt: 'Khối lập phương',
      },
    ],
    manipulatives: [
      {
        id: 'angle-lines',
        title: 'Ê-ke kiểm tra góc',
        prompt: 'Đặt ê-ke vào góc để kiểm tra góc vuông, góc nhọn hay góc tù.',
        initialConfig: { angle: 90 },
        tasks: ['Đặt góc 90°.', 'Thử góc 60°.', 'Thử góc 120°.'],
      },
      {
        id: 'geometry-area',
        title: 'Vẽ bán kính và đường kính',
        prompt: 'Thay đổi kích thước để quan sát hình và các cạnh của nó.',
        initialConfig: { length: 5, width: 5 },
        tasks: ['Quan sát 4 cạnh.', 'Tìm trung điểm.', 'Đếm số góc vuông.'],
      },
    ],
    generatorIds: [],
  },
  {
    objectives: [
      'Nhân số có hai chữ số với số có một chữ số và chia số có hai chữ số cho số có một chữ số.',
      'Chia có dư, kiểm tra điều kiện số dư bé hơn số chia.',
      'Tính giá trị biểu thức có ngoặc và giải toán bằng hai bước tính.',
    ],
    skill: {
      title: 'Nhân chia trong phạm vi 100',
      method: 'Đặt tính thẳng cột, nhân từ hàng đơn vị; khi chia có dư thì kiểm tra lại phép thử.',
      examples: [
        { question: 'Tính 23 × 4.', solution: '23 × 4 = 92.' },
        { question: '38 : 5 = ?', solution: '38 = 5 × 7 + 3 nên 38 : 5 = 7 dư 3.' },
      ],
    },
    mistakes: [
      {
        wrong: '38 : 5 = 8 dư 2',
        why: 'Chưa kiểm tra 5 × 8 + 2 = 42 khác 38.',
        fix: 'Thử lại: 5 × 7 + 3 = 38 nên thương 7, dư 3.',
      },
      {
        wrong: '4 + 3 × 5 = 35',
        why: 'Chưa nhân trước khi cộng.',
        fix: 'Nhân trước: 3 × 5 = 15, rồi 4 + 15 = 19.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 23, b: 4, op: '×' },
        caption: 'Đặt tính nhân 23 × 4 thẳng cột.',
        alt: 'Phép tính 23 nhân 4 đặt thẳng cột',
      },
      {
        preset: 'array',
        params: { rows: 5, cols: 7, remainder: 3 },
        caption: 'Chia 38 cái thành 5 nhóm, mỗi nhóm 7 cái dư 3.',
        alt: 'Mảng chia 5 nhóm, mỗi nhóm 7 chấm dư 3',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính nhân, chia',
        prompt: 'Nhập hai số và chọn phép tính để kiểm tra kết quả.',
        initialConfig: { a: 23, b: 4, op: '×' },
        tasks: ['Tính 23 × 4.', 'Đổi sang 92 : 4.', 'Kiểm tra lại.'],
      },
      {
        id: 'multiplication-array',
        title: 'Chia nhóm có dư',
        prompt: 'Xếp chấm theo nhóm để thấy thương và số dư.',
        initialConfig: { mode: 'array', rows: 5, cols: 7, remainder: 3 },
        tasks: ['Xếp 5 nhóm, mỗi nhóm 7.', 'Đếm 3 chấm dư.', 'Viết 38 : 5 = 7 dư 3.'],
      },
    ],
    generatorIds: ['g3-mul-2digit', 'g3-div-remainder', 'g3-expression'],
  },
  {
    objectives: [
      'Nhận biết mi-li-mét, gam, mi-li-lít và độ C; đổi được các đơn vị đo đã học.',
      'Đọc số đo trên thước, cân, ca đong và nhiệt kế.',
      'So sánh, cộng, trừ các số đo cùng đơn vị trong tình huống thực tế.',
    ],
    skill: {
      title: 'Đơn vị đo mm, g, ml và °C',
      method: 'Ghi nhớ 1 cm = 10 mm, 1 kg = 1 000 g, 1 l = 1 000 ml; đọc vạch đo từ số 0.',
      examples: [
        { question: '3 cm bằng bao nhiêu mm?', solution: '3 cm = 30 mm.' },
        { question: '2 l bằng bao nhiêu ml?', solution: '2 l = 2 000 ml.' },
      ],
    },
    mistakes: [
      {
        wrong: '1 cm = 100 mm.',
        why: 'Mỗi xăng-ti-mét có 10 mi-li-mét.',
        fix: '1 cm = 10 mm, 1 m = 100 cm.',
      },
      {
        wrong: 'Đọc nhiệt kế là 20 phút.',
        why: 'Nhiệt độ đo bằng độ C, không phải phút.',
        fix: 'Ghi đơn vị °C sau số đo nhiệt độ.',
      },
    ],
    visuals: [
      {
        preset: 'ruler',
        params: { value: 7, max: 10, unit: 'mm' },
        caption: 'Thước kẻ có vạch mi-li-mét để đo vật nhỏ.',
        alt: 'Thước chia vạch mi-li-mét',
      },
      {
        preset: 'thermometer',
        params: { value: 25 },
        caption: 'Nhiệt kế chỉ 25 độ C.',
        alt: 'Nhiệt kế chỉ 25 độ C',
      },
    ],
    manipulatives: [
      {
        id: 'measurement-scale',
        title: 'Thước mi-li-mét',
        prompt: 'Kéo thanh trượt để đọc số đo theo mi-li-mét.',
        initialConfig: { value: 7, min: 0, max: 100, step: 1, unit: 'mm', label: 'Độ dài' },
        tasks: ['Chọn 30 mm.', 'Đổi ra 3 cm.', 'Đọc một số đo bất kì.'],
      },
      {
        id: 'measurement-scale',
        title: 'Nhiệt kế độ C',
        prompt: 'Kéo cột thủy ngân để đọc nhiệt độ.',
        initialConfig: {
          value: 25,
          min: -10,
          max: 45,
          step: 1,
          unit: '°C',
          mode: 'thermometer',
          label: 'Nhiệt độ',
        },
        tasks: ['Chỉnh 25 °C.', 'Chỉnh 0 °C.', 'So sánh hai nhiệt độ.'],
      },
    ],
    generatorIds: ['g3-convert-unit', 'g3-temperature'],
  },
  {
    objectives: [
      'Nhân số có ba chữ số và chia số có ba chữ số cho số có một chữ số.',
      'Tính giá trị biểu thức số có ngoặc theo đúng thứ tự.',
      'So sánh số lớn gấp mấy lần số bé và giải toán có hai bước tính.',
    ],
    skill: {
      title: 'Nhân chia số ba chữ số',
      method: 'Đặt tính thẳng cột, nhân hoặc chia từng hàng; kiểm tra thương bằng phép nhân ngược.',
      examples: [
        { question: 'Tính 213 × 3.', solution: '213 × 3 = 639.' },
        { question: 'Tính 639 : 3.', solution: '639 : 3 = 213.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Quên nhân chữ số 0 ở giữa.',
        why: '0 nhân với số nào cũng bằng 0 nhưng vẫn phải ghi trong phép tính.',
        fix: '213 × 3 = 639, không bỏ hàng chục.',
      },
      {
        wrong: 'Chia 639 : 3 được 23.',
        why: 'Thiếu chữ số 1 ở hàng chục của thương.',
        fix: '639 : 3 = 213.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 213, b: 3, op: '×' },
        caption: 'Đặt tính nhân số ba chữ số với số một chữ số.',
        alt: 'Phép tính 213 nhân 3',
      },
      {
        preset: 'place-value-large',
        params: { value: 639 },
        caption: 'Số 639 gồm 6 trăm, 3 chục, 9 đơn vị.',
        alt: 'Mô hình trăm, chục, đơn vị của 639',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính ba chữ số',
        prompt: 'Nhập số ba chữ số để nhân hoặc chia với số một chữ số.',
        initialConfig: { a: 213, b: 3, op: '×' },
        tasks: ['Tính 213 × 3.', 'Đổi sang 639 : 3.', 'Kiểm tra kết quả.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Mô hình trăm, chục, đơn vị',
        prompt: 'Nhập số để đổi trăm, chục, đơn vị khi nhân, chia.',
        initialConfig: { value: 639 },
        tasks: ['Nhập 639.', 'Đổi 10 chục thành 1 trăm.', 'Kiểm tra kết quả.'],
      },
    ],
    generatorIds: ['g3-mul-1000', 'g3-div-1000'],
  },
  {
    objectives: [
      'Hệ thống kiến thức số, bốn phép tính trong phạm vi 1 000 đến 100, hình học và đo lường học kì 1.',
      'Phân biệt lỗi hay gặp: thứ tự phép tính và số dư lớn hơn số chia.',
      'Giải được bài toán có lời văn một bước và kiểm tra kết quả bằng phép tính ngược.',
    ],
    skill: {
      title: 'Ôn tập tổng hợp học kì 1',
      method: 'Đọc kĩ đề, xác định dạng toán, tính từng bước và kiểm tra lại.',
      examples: [
        { question: 'Tính 48 : 5.', solution: '48 = 5 × 9 + 3 nên 48 : 5 = 9 dư 3.' },
        { question: 'Tính 6 + 4 × 7.', solution: '6 + 28 = 34.' },
      ],
    },
    mistakes: [
      {
        wrong: '48 : 5 = 8 dư 8.',
        why: 'Số dư không được lớn hơn hoặc bằng số chia.',
        fix: '48 : 5 = 9 dư 3.',
      },
      {
        wrong: 'Tính (6 + 4) × 7 thành 6 + 4 × 7.',
        why: 'Ngoặc thay đổi thứ tự thực hiện.',
        fix: 'Có ngoặc thì tính trong ngoặc trước.',
      },
    ],
    visuals: [
      {
        preset: 'number-line',
        params: { min: 0, max: 1000, value: 500 },
        caption: 'Ôn tia số và các phép tính trong phạm vi 1 000.',
        alt: 'Tia số từ 0 đến 1000',
      },
      {
        preset: 'array',
        params: { rows: 6, cols: 8 },
        caption: 'Ôn mảng nhân và chia đều.',
        alt: 'Mảng chấm 6 hàng 8 cột',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Ôn đặt tính',
        prompt: 'Nhập hai số để ôn cộng, trừ, nhân, chia.',
        initialConfig: { a: 48, b: 5, op: ':' },
        tasks: ['Tính 48 : 5.', 'Tính 48 + 5.', 'Kiểm tra lại.'],
      },
      {
        id: 'multiplication-array',
        title: 'Ôn bảng cửu chương',
        prompt: 'Mở bảng nhân để ôn các phép tính đã học.',
        initialConfig: { mode: 'table', factor: 7 },
        tasks: ['Mở bảng 7.', 'Bấm ô 7 × 6.', 'Đọc phép chia 42 : 7.'],
      },
    ],
    generatorIds: ['g3-add-1000', 'g3-sub-1000', 'g3-mul-9', 'g3-div-remainder'],
  },
  {
    objectives: [
      'Đọc, viết, so sánh số có bốn chữ số và phân tích theo hàng nghìn, trăm, chục, đơn vị.',
      'Làm tròn số đến hàng chục, hàng trăm; đọc, viết chữ số La Mã từ I đến XX.',
      'Nhận biết số lớn nhất, số nhỏ nhất có bốn chữ số.',
    ],
    skill: {
      title: 'Số đến 10 000 và chữ số La Mã',
      method:
        'Xác định chữ số hàng nghìn trước, sau đó đến trăm, chục, đơn vị; nhớ bảng chữ số La Mã I–XX.',
      examples: [
        {
          question: 'Số 4 508 gồm mấy nghìn, mấy trăm?',
          solution: '4 nghìn, 5 trăm, 0 chục, 8 đơn vị.',
        },
        { question: 'XIV là số mấy?', solution: 'XIV = 10 + 4 = 14.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc 4 508 là "bốn nghìn năm trăm linh tám mươi".',
        why: 'Hàng đơn vị là 8, không phải 80.',
        fix: 'Đọc là bốn nghìn năm trăm linh tám.',
      },
      { wrong: 'IX = 11.', why: 'I đứng trước X thì trừ đi 1.', fix: 'IX = 10 - 1 = 9.' },
    ],
    visuals: [
      {
        preset: 'roman',
        params: { value: 14 },
        caption: 'Bảng chữ số La Mã từ I đến XX.',
        alt: 'Bảng số La Mã I đến XX',
      },
      {
        preset: 'number-line',
        params: { min: 0, max: 10000, value: 4508 },
        caption: 'Tia số 0 – 10 000 minh họa làm tròn số.',
        alt: 'Tia số từ 0 đến 10000',
      },
    ],
    manipulatives: [
      {
        id: 'roman-numeral',
        title: 'Ghép chữ số La Mã',
        prompt: 'Bấm chọn số để xem cách ghép chữ số La Mã từ I đến XX.',
        initialConfig: { value: 14 },
        tasks: ['Chọn 14.', 'Đọc XIV.', 'Thử chọn IX.'],
      },
      {
        id: 'number-line',
        title: 'Tia số đến 10 000',
        prompt: 'Kéo thanh trượt để làm tròn số đến hàng chục, hàng trăm.',
        initialConfig: { min: 0, max: 10000, value: 4508 },
        tasks: ['Chọn 4 508.', 'Làm tròn hàng chục.', 'Làm tròn hàng trăm.'],
      },
    ],
    generatorIds: ['g3-numbers-10000', 'g3-round-10000', 'g3-roman'],
  },
  {
    objectives: [
      'Phân biệt chu vi (đường viền ngoài) và diện tích (số ô vuông phủ kín bề mặt).',
      'Tính chu vi, diện tích hình chữ nhật và hình vuông; tìm cạnh khi biết chu vi hoặc diện tích.',
      'Giải bài toán thực tế về chu vi, diện tích kèm đơn vị cm và cm².',
    ],
    skill: {
      title: 'Chu vi và diện tích',
      method: 'Chu vi = tổng độ dài các cạnh; diện tích = số ô vuông cạnh 1 cm phủ kín hình.',
      examples: [
        {
          question: 'Hình chữ nhật dài 8 cm, rộng 5 cm. Tính chu vi.',
          solution: '(8 + 5) × 2 = 26 cm.',
        },
        { question: 'Hình đó có diện tích bao nhiêu?', solution: '8 × 5 = 40 cm².' },
      ],
    },
    mistakes: [
      {
        wrong: 'Ghi chu vi là 40 cm².',
        why: 'Chu vi là độ dài, dùng cm.',
        fix: 'Chu vi 26 cm, diện tích 40 cm².',
      },
      {
        wrong: 'Lấy chu vi = dài × rộng.',
        why: 'dài × rộng là diện tích.',
        fix: 'Chu vi = (dài + rộng) × 2.',
      },
    ],
    visuals: [
      {
        preset: 'grid-area',
        params: { length: 8, width: 5 },
        caption: 'Lưới ô vuông 1 cm²: đếm ô để thấy diện tích và viền để thấy chu vi.',
        alt: 'Lưới ô vuông hình chữ nhật 8 cột 5 hàng',
      },
      {
        preset: 'shape',
        params: { sides: 4, label: 'Hình chữ nhật' },
        caption: 'Hình chữ nhật có 4 cạnh và 4 góc vuông.',
        alt: 'Hình chữ nhật',
      },
    ],
    manipulatives: [
      {
        id: 'geometry-area',
        title: 'Lưới ô vuông 1 cm²',
        prompt: 'Kéo dài, rộng để xem số ô vuông tăng và chu vi thay đổi thế nào.',
        initialConfig: { mode: 'grid', length: 8, width: 5 },
        tasks: ['Xếp hình 8 × 5.', 'Đọc diện tích.', 'Đọc chu vi.'],
      },
      {
        id: 'angle-lines',
        title: 'Kiểm tra góc vuông',
        prompt: 'Dùng ê-ke kiểm tra các góc của hình chữ nhật.',
        initialConfig: { angle: 90 },
        tasks: ['Đặt góc 90°.', 'Kiểm tra 4 góc.', 'So với góc 60°.'],
      },
    ],
    generatorIds: ['g3-perimeter-area', 'g3-missing-side'],
  },
  {
    objectives: [
      'Cộng, trừ, nhân, chia số có bốn chữ số với số có một chữ số trong phạm vi 10 000.',
      'Tính nhẩm tròn nghìn, tròn trăm và kiểm tra kết quả bằng ước lượng.',
      'Giải bài toán rút về đơn vị bằng hai bước tính.',
    ],
    skill: {
      title: 'Bốn phép tính đến 10 000',
      method: 'Đặt tính thẳng cột theo hàng, nhớ và mượn đúng; rút về đơn vị để giải toán.',
      examples: [
        { question: 'Tính 3 456 + 1 289.', solution: '3 456 + 1 289 = 4 745.' },
        { question: '3 hộp, mỗi hộp 24 cái. Có bao nhiêu cái?', solution: '24 × 3 = 72 cái.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đặt 3 456 + 1 289 lệch cột nghìn.',
        why: 'Các chữ số cùng hàng phải thẳng cột.',
        fix: 'Viết thẳng hàng nghìn, trăm, chục, đơn vị.',
      },
      {
        wrong: 'Tính nhẩm 2 000 + 3 000 = 500.',
        why: 'Nhầm hàng nghìn thành hàng trăm.',
        fix: '2 nghìn + 3 nghìn = 5 nghìn = 5 000.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 3456, b: 1289, op: '+' },
        caption: 'Đặt tính cộng bốn chữ số thẳng cột.',
        alt: 'Phép tính 3456 cộng 1289',
      },
      {
        preset: 'place-value-large',
        params: { value: 3456 },
        caption: 'Số 3 456 gồm 3 nghìn, 4 trăm, 5 chục, 6 đơn vị.',
        alt: 'Mô hình hàng của số 3456',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính bốn chữ số',
        prompt: 'Nhập hai số để cộng, trừ, nhân, chia và kiểm tra kết quả.',
        initialConfig: { a: 3456, b: 1289, op: '+' },
        tasks: ['Tính 3 456 + 1 289.', 'Thử phép trừ.', 'Kiểm tra lại.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Mô hình hàng',
        prompt: 'Nhập số bốn chữ số để xem nghìn, trăm, chục, đơn vị.',
        initialConfig: { value: 3456 },
        tasks: ['Nhập 3 456.', 'Đọc số nghìn.', 'Đổi 10 trăm thành 1 nghìn.'],
      },
    ],
    generatorIds: ['g3-add-10000', 'g3-sub-10000', 'g3-mul-10000', 'g3-div-10000'],
  },
  {
    objectives: [
      'Đọc, viết, so sánh số có năm chữ số đến 100 000 và xác định hàng chục nghìn.',
      'Làm tròn số đến hàng nghìn và hàng chục nghìn.',
      'Nhận biết số nhỏ nhất, số lớn nhất có năm chữ số.',
    ],
    skill: {
      title: 'Số đến 100 000',
      method:
        'Viết số theo từng hàng, so sánh từ hàng cao nhất xuống và làm tròn theo chữ số đứng sau hàng cần giữ.',
      examples: [
        { question: 'Trong 54 321, chữ số 5 ở hàng nào?', solution: 'Hàng chục nghìn.' },
        { question: 'Làm tròn 45 678 đến hàng nghìn.', solution: '46 000.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc 10 000 là "mười trăm".',
        why: '10 nghìn = 1 chục nghìn.',
        fix: '10 000 đọc là mười nghìn.',
      },
      {
        wrong: 'Làm tròn 45 678 đến hàng nghìn được 45 000.',
        why: 'Chữ số hàng trăm là 6 nên phải làm tròn lên.',
        fix: '45 678 làm tròn thành 46 000.',
      },
    ],
    visuals: [
      {
        preset: 'place-value-large',
        params: { value: 54321 },
        caption: 'Số 54 321 có 5 chục nghìn, 4 nghìn, 3 trăm, 2 chục, 1 đơn vị.',
        alt: 'Bảng hàng của số 54321',
      },
      {
        preset: 'number-line',
        params: { min: 0, max: 100000, value: 45678 },
        caption: 'Tia số 0 – 100 000 giúp so sánh và làm tròn.',
        alt: 'Tia số từ 0 đến 100000',
      },
    ],
    manipulatives: [
      {
        id: 'number-line',
        title: 'Tia số đến 100 000',
        prompt: 'Kéo thanh trượt để so sánh và làm tròn số năm chữ số.',
        initialConfig: { min: 0, max: 100000, value: 45678 },
        tasks: ['Chọn 45 678.', 'Làm tròn hàng nghìn.', 'Làm tròn hàng chục nghìn.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Bảng hàng chục nghìn',
        prompt: 'Nhập số năm chữ số để xem đủ các hàng.',
        initialConfig: { value: 54321 },
        tasks: ['Nhập 54 321.', 'Đọc hàng chục nghìn.', 'So sánh với 45 678.'],
      },
    ],
    generatorIds: ['g3-numbers-100000', 'g3-round-100000'],
  },
  {
    objectives: [
      'Cộng, trừ số có năm chữ số có nhớ, mượn nhiều lần và đặt tính đúng các hàng.',
      'Ước lượng kết quả trước khi tính để kiểm tra độ hợp lí.',
      'Giải bài toán thực tế có cộng, trừ số có năm chữ số.',
    ],
    skill: {
      title: 'Cộng, trừ đến 100 000',
      method: 'Đặt tính thẳng cột, cộng hoặc trừ từ phải sang trái, ghi nhớ và mượn rõ ràng.',
      examples: [
        { question: 'Tính 25 384 + 13 642.', solution: '25 384 + 13 642 = 39 026.' },
        { question: 'Ước lượng 25 000 + 14 000.', solution: 'Khoảng 39 000.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Quên nhớ 1 ở hàng chục khi cộng.',
        why: 'Tổng hàng chục vượt quá 9.',
        fix: 'Viết chữ số hàng chục và nhớ 1 sang hàng trăm.',
      },
      {
        wrong: 'Không mượn khi trừ hàng đơn vị.',
        why: 'Chữ số bị trừ nhỏ hơn chữ số trừ.',
        fix: 'Mượn 1 chục rồi trừ tiếp.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 25384, b: 13642, op: '+' },
        caption: 'Đặt tính cộng năm chữ số thẳng cột.',
        alt: 'Phép tính 25384 cộng 13642',
      },
      {
        preset: 'place-value-large',
        params: { value: 25384 },
        caption: 'Số 25 384 có đủ năm hàng từ chục nghìn đến đơn vị.',
        alt: 'Bảng hàng của số 25384',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính năm chữ số',
        prompt: 'Nhập hai số năm chữ số để kiểm tra cộng, trừ.',
        initialConfig: { a: 25384, b: 13642, op: '+' },
        tasks: ['Tính 25 384 + 13 642.', 'Đổi sang phép trừ.', 'Kiểm tra bằng ước lượng.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Đổi hàng',
        prompt: 'Nhập số để đổi 10 đơn vị thành 1 chục, 10 chục thành 1 trăm.',
        initialConfig: { value: 25384 },
        tasks: ['Nhập 25 384.', 'Đổi 10 chục.', 'Đọc kết quả.'],
      },
    ],
    generatorIds: ['g3-add-100000', 'g3-sub-100000'],
  },
  {
    objectives: [
      'Xem giờ chính xác đến từng phút, phân biệt giờ hơn và giờ kém.',
      'Biết năm nhuận có 366 ngày, số ngày của từng tháng trong năm.',
      'Đọc, viết tiền Việt Nam đến mệnh giá 100 000 đồng và tính tiền mua bán đơn giản.',
    ],
    skill: {
      title: 'Đồng hồ, lịch và tiền Việt Nam',
      method:
        'Đọc kim phút theo từng vạch 1 phút; dùng lịch tháng để xác định số ngày; cộng, trừ tiền theo mệnh giá.',
      examples: [
        { question: '7 giờ 45 phút còn gọi là mấy giờ kém?', solution: '8 giờ kém 15 phút.' },
        {
          question: 'Đưa 100 000 đồng mua đồ 65 000 đồng, trả lại bao nhiêu?',
          solution: '35 000 đồng.',
        },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc 7 giờ 45 phút là 7 giờ kém 45 phút.',
        why: 'Giờ kém tính phần còn thiếu đến giờ sau.',
        fix: '8 giờ - 45 phút = 8 giờ kém 15 phút.',
      },
      {
        wrong: 'Cho năm 2026 là năm nhuận.',
        why: '2026 không chia hết cho 4.',
        fix: '2026 có 365 ngày; 2024, 2028 là năm nhuận.',
      },
    ],
    visuals: [
      {
        preset: 'clock-face',
        params: { hour: 7, minute: 45 },
        caption: 'Đồng hồ chỉ 7 giờ 45 phút, còn gọi là 8 giờ kém 15 phút.',
        alt: 'Đồng hồ chỉ 7 giờ 45 phút',
      },
      {
        preset: 'calendar',
        params: { month: 2, year: 2024 },
        caption: 'Lịch tháng 2 năm nhuận có 29 ngày.',
        alt: 'Lịch tháng 2 năm 2024',
      },
    ],
    manipulatives: [
      {
        id: 'clock-calendar',
        title: 'Đồng hồ từng phút',
        prompt: 'Kéo kim giờ, kim phút từng vạch 1 phút để đọc giờ hơn và giờ kém.',
        initialConfig: { hour: 7, minute: 45, step: 1 },
        tasks: ['Chỉnh 7 giờ 45 phút.', 'Đọc 8 giờ kém 15 phút.', 'Đổi sang 19 giờ 45 phút.'],
      },
      {
        id: 'measurement-scale',
        title: 'Khay tiền Việt Nam',
        prompt: 'Chọn mệnh giá tiền để tính tổng và tiền thối lại.',
        initialConfig: {
          value: 50000,
          min: 0,
          max: 200000,
          step: 1000,
          unit: 'đồng',
          mode: 'money',
          label: 'Số tiền',
        },
        tasks: ['Chọn 100 000 đồng.', 'Mua đồ 65 000 đồng.', 'Đọc tiền thối lại.'],
      },
    ],
    generatorIds: ['g3-clock', 'g3-calendar', 'g3-money'],
  },
  {
    objectives: [
      'Nhân, chia số có năm chữ số cho số có một chữ số trong phạm vi 100 000.',
      'Giải bài toán nhân, chia có dư ở phạm vi lớn và kiểm tra kết quả.',
      'Kiểm tra phép chia bằng phép nhân ngược trong phạm vi 100 000.',
    ],
    skill: {
      title: 'Nhân chia đến 100 000',
      method:
        'Đặt tính thẳng cột, nhân hoặc chia từng hàng; kiểm tra phép chia bằng phép nhân ngược.',
      examples: [
        { question: 'Tính 12 345 × 3.', solution: '12 345 × 3 = 37 035.' },
        { question: 'Tính 80 000 : 4.', solution: '80 000 : 4 = 20 000.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Bỏ chữ số 0 ở giữa thương.',
        why: 'Khi chia có hàng không đủ chia thì ghi 0 rồi chia tiếp.',
        fix: 'Ghi đủ các chữ số trong thương.',
      },
      {
        wrong: 'Quên kiểm tra số dư.',
        why: 'Số dư phải bé hơn số chia.',
        fix: 'Kiểm tra: số bị chia = số chia × thương + số dư.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 12345, b: 3, op: '×' },
        caption: 'Đặt tính nhân số năm chữ số.',
        alt: 'Phép tính 12345 nhân 3',
      },
      {
        preset: 'array',
        params: { rows: 4, cols: 9, remainder: 2 },
        caption: 'Mô hình chia có dư: mỗi nhóm 9, dư 2.',
        alt: 'Mô hình chia thành 4 nhóm, dư 2',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính nhân, chia năm chữ số',
        prompt: 'Nhập số để nhân hoặc chia với số một chữ số.',
        initialConfig: { a: 12345, b: 3, op: '×' },
        tasks: ['Tính 12 345 × 3.', 'Đổi sang 37 035 : 3.', 'Kiểm tra lại.'],
      },
      {
        id: 'multiplication-array',
        title: 'Chia nhóm và dư',
        prompt: 'Xếp chấm theo nhóm để kiểm tra thương và số dư.',
        initialConfig: { mode: 'array', rows: 4, cols: 9, remainder: 2 },
        tasks: ['Xếp 4 nhóm, mỗi nhóm 9.', 'Đếm 2 chấm dư.', 'Viết phép chia tương ứng.'],
      },
    ],
    generatorIds: ['g3-mul-100000', 'g3-div-100000'],
  },
  {
    objectives: [
      'Thu thập, phân loại, ghi chép số liệu vào bảng và đọc bảng thống kê đơn giản.',
      'Ghi kết quả lặp lại của phép thử tung đồng xu, xúc xắc bằng vạch kiểm đếm.',
      'Phân biệt sự kiện chắc chắn, có thể và không thể xảy ra.',
    ],
    skill: {
      title: 'Thống kê và xác suất',
      method: 'Dùng vạch kiểm đếm để ghi từng lần thử, sau đó đếm và nhận xét về khả năng xảy ra.',
      examples: [
        { question: 'Tung đồng xu 10 lần, sấp 6 lần. Ngửa mấy lần?', solution: '10 - 6 = 4 lần.' },
        { question: 'Xúc xắc có mặt 7 không?', solution: 'Không, sự kiện đó không thể xảy ra.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Mỗi vạch kiểm đếm tính là 5.',
        why: 'Mỗi vạch là một lần; 5 vạch mới lập thành một nhóm.',
        fix: 'Đếm nhóm 5 rồi cộng vạch lẻ.',
      },
      {
        wrong: 'Cho sự kiện có thể là chắc chắn.',
        why: 'Có thể xảy ra không có nghĩa là luôn xảy ra.',
        fix: 'Phân biệt chắc chắn – có thể – không thể.',
      },
    ],
    visuals: [
      {
        preset: 'picture-graph',
        params: { data: graphData },
        caption: 'Biểu đồ tranh về loại quả yêu thích của lớp.',
        alt: 'Biểu đồ tranh về loại quả',
      },
      {
        preset: 'probability',
        params: { tool: 'coin' },
        caption: 'Đồng xu có hai mặt sấp và ngửa.',
        alt: 'Minh họa đồng xu và các mặt',
      },
    ],
    manipulatives: [
      {
        id: 'motion-chart',
        title: 'Lập bảng số liệu',
        prompt: 'Bấm thêm, bớt để lập bảng thống kê và đọc số liệu.',
        initialConfig: { mode: 'chart', data: graphData },
        tasks: ['Tăng số xoài lên 8.', 'Đọc số táo.', 'Tính tổng số quả.'],
      },
      {
        id: 'motion-chart',
        title: 'Tung đồng xu, xúc xắc',
        prompt: 'Bấm thử từng lần hoặc 10 lần để ghi kết quả vào bảng.',
        initialConfig: { mode: 'probability', tool: 'coin' },
        tasks: ['Tung 1 lần.', 'Tung 10 lần.', 'Đọc bảng kết quả.'],
      },
    ],
    generatorIds: ['g3-statistics', 'g3-probability'],
  },
  {
    objectives: [
      'Hệ thống toàn bộ kiến thức Toán 3: số đến 100 000, bốn phép tính, hình học, đo lường, thống kê.',
      'Vận dụng giải bài toán tổng hợp và tự kiểm tra kết quả.',
      'Tự nhận ra và sửa các lỗi thường gặp khi làm bài cuối năm.',
    ],
    skill: {
      title: 'Vận dụng tổng hợp cuối năm',
      method:
        'Đọc kĩ đề, chọn phép tính phù hợp, tính từng bước và kiểm tra bằng phép tính ngược hoặc ước lượng.',
      examples: [
        {
          question: 'Hình chữ nhật dài 15 cm, rộng 8 cm. Tính diện tích.',
          solution: '15 × 8 = 120 cm².',
        },
        {
          question: '12 hộp, mỗi hộp 24 quyển. Có bao nhiêu quyển?',
          solution: '24 × 12 = 288 quyển.',
        },
      ],
    },
    mistakes: [
      {
        wrong: 'Chọn sai phép tính trong bài toán có lời văn.',
        why: 'Chưa xác định đúng dữ kiện và yêu cầu.',
        fix: 'Gạch chân từ khóa rồi chọn phép tính.',
      },
      {
        wrong: 'Không ghi đơn vị sau kết quả.',
        why: 'Số đo cần đơn vị đi kèm.',
        fix: 'Viết cm, cm², kg, l, °C hoặc đồng phù hợp.',
      },
    ],
    visuals: [
      {
        preset: 'number-line',
        params: { min: 0, max: 100000, value: 50000 },
        caption: 'Ôn số và phép tính đến 100 000.',
        alt: 'Tia số từ 0 đến 100000',
      },
      {
        preset: 'grid-area',
        params: { length: 6, width: 4 },
        caption: 'Ôn chu vi và diện tích trên lưới ô vuông.',
        alt: 'Lưới ô vuông 6 cột 4 hàng',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Ôn đặt tính cuối năm',
        prompt: 'Nhập hai số để ôn bốn phép tính.',
        initialConfig: { a: 25384, b: 13642, op: '+' },
        tasks: ['Tính 25 384 + 13 642.', 'Thử phép nhân.', 'Kiểm tra kết quả.'],
      },
      {
        id: 'geometry-area',
        title: 'Ôn chu vi, diện tích',
        prompt: 'Kéo kích thước hình để ôn tính chu vi và diện tích.',
        initialConfig: { mode: 'grid', length: 6, width: 4 },
        tasks: ['Xếp hình 6 × 4.', 'Đọc diện tích.', 'Đọc chu vi.'],
      },
    ],
    generatorIds: ['g3-add-100000', 'g3-sub-100000', 'g3-mul-10000', 'g3-perimeter-area'],
  },
];
