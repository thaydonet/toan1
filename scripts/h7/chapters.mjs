/* Cấu hình nội dung 12 chủ đề Toán Lớp 5 (Sprint H7). */

const pieData = [
  { label: 'Toán', percent: 30 },
  { label: 'Tiếng Việt', percent: 25 },
  { label: 'Tiếng Anh', percent: 20 },
  { label: 'Khác', percent: 25 },
];

export const chapterContent = [
  {
    objectives: [
      'Ôn tập số tự nhiên, phân số và các phép tính với số tự nhiên, phân số trong phạm vi đã học.',
      'Nhận biết phân số thập phân, hỗn số và chuyển đổi giữa phân số, hỗn số, số thập phân.',
      'Giải bài toán tổng hợp về hình học và đo lường bằng hai bước tính.',
    ],
    skill: {
      title: 'Ôn tập phân số và hỗn số',
      method:
        'Quy đồng mẫu số khi cộng trừ phân số khác mẫu; đổi hỗn số thành phân số trước khi tính.',
      examples: [
        { question: 'Tính 1/2 + 1/3.', solution: '3/6 + 2/6 = 5/6.' },
        { question: 'Đổi 2 3/4 thành phân số.', solution: '2 3/4 = 11/4.' },
      ],
    },
    mistakes: [
      {
        wrong: '1/2 + 1/3 = 2/5',
        why: 'Cộng tử với tử, mẫu với mẫu mà chưa quy đồng.',
        fix: 'Quy đồng mẫu 6: 3/6 + 2/6 = 5/6.',
      },
      {
        wrong: 'Đổi 2 3/4 thành 5/4',
        why: 'Quên nhân phần nguyên với mẫu số.',
        fix: '2 × 4 + 3 = 11 nên được 11/4.',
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
        caption: 'Quy đồng 1/2 và 1/3 để cộng hai phân số khác mẫu.',
        alt: 'Thanh phân số 1/2 và 1/3',
      },
      {
        preset: 'mixed-number',
        params: { whole: 2, numerator: 3, denominator: 4 },
        caption: 'Hỗn số 2 3/4 gồm 2 đơn vị và 3/4.',
        alt: 'Minh họa hỗn số 2 và 3 phần 4',
      },
    ],
    manipulatives: [
      {
        id: 'fraction-visualizer',
        title: 'Quy đồng thanh phân số',
        prompt: 'Quan sát hai thanh đã quy đồng mẫu số để cộng, trừ.',
        initialConfig: {
          mode: 'compare',
          numerator: 1,
          denominator: 2,
          numerator2: 1,
          denominator2: 3,
        },
        tasks: ['Quy đồng mẫu 6.', 'Cộng hai thanh.', 'Đọc kết quả 5/6.'],
      },
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính số tự nhiên',
        prompt: 'Nhập số lớn để ôn bốn phép tính với số tự nhiên.',
        initialConfig: { a: 546321, b: 123456, op: '+' },
        tasks: ['Tính tổng.', 'Đổi sang phép trừ.', 'Kiểm tra kết quả.'],
      },
    ],
    generatorIds: [
      'g5-natural-addsub',
      'g5-fraction-addsub',
      'g5-fraction-decimal',
      'g5-mixed-number',
    ],
  },
  {
    objectives: [
      'Nhận biết cấu tạo số thập phân: phần nguyên, phần thập phân, hàng phần mười, phần trăm, phần nghìn.',
      'So sánh và làm tròn số thập phân; viết số đo độ dài, khối lượng dưới dạng số thập phân.',
      'Đọc và viết đúng số thập phân có dấu phẩy theo chuẩn tiếng Việt.',
    ],
    skill: {
      title: 'Cấu tạo và so sánh số thập phân',
      method:
        'Đọc phần nguyên trước dấu phẩy rồi đến phần thập phân; so sánh từ phần nguyên đến hàng thập phân cao nhất.',
      examples: [
        { question: 'Số 3,47 gồm mấy phần mười?', solution: '4 phần mười và 7 phần trăm.' },
        { question: 'So sánh 2,9 và 2,89.', solution: '2,9 lớn hơn vì 2,9 = 2,90.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Cho 2,9 bé hơn 2,89 vì 9 bé hơn 89.',
        why: 'Chưa so sánh cùng hàng thập phân.',
        fix: '2,9 = 2,90 nên lớn hơn 2,89.',
      },
      {
        wrong: 'Làm tròn 3,47 thành 3,4 mà quên xét hàng phần trăm.',
        why: '7 lớn hơn 5 nên phải làm tròn lên.',
        fix: '3,47 làm tròn phần mười được 3,5.',
      },
    ],
    visuals: [
      {
        preset: 'decimal-line',
        params: { min: 0, max: 1, value: 0.7 },
        caption: 'Phóng to tia số 0 – 1 để thấy vị trí phần mười.',
        alt: 'Tia số thập phân từ 0 đến 1 đánh dấu 0,7',
      },
      {
        preset: 'place-value-large',
        params: { value: 347 },
        caption: 'Mô hình hàng hỗ trợ đọc cấu tạo số thập phân 3,47.',
        alt: 'Mô hình hàng của số 347',
      },
    ],
    manipulatives: [
      {
        id: 'number-line',
        title: 'Tia số thập phân zoom',
        prompt: 'Phóng to khoảng 0 – 1 rồi đến 0,1 để xem vị trí số thập phân.',
        initialConfig: { min: 0, max: 1, step: 0.1, value: 0.7, decimals: 1 },
        tasks: ['Chọn 0,7.', 'Thu nhỏ khoảng.', 'Đọc 0,75 nếu có.'],
      },
      {
        id: 'fraction-visualizer',
        title: 'Phân số thập phân',
        prompt: 'Chuyển phân số thập phân thành số thập phân trên thanh.',
        initialConfig: { mode: 'percent', percent: 47 },
        tasks: ['Chọn 47%.', 'Đọc 0,47.', 'Đổi thành 47/100.'],
      },
    ],
    generatorIds: [
      'g5-decimal-compare',
      'g5-decimal-round',
      'g5-fraction-decimal',
      'g5-decimal-measure',
    ],
  },
  {
    objectives: [
      'Nhận biết ki-lô-mét vuông và héc-ta; mối quan hệ 1 km² = 100 ha = 10 000 m².',
      'Quy đổi các đơn vị đo diện tích đã học và giải bài toán thực tế về diện tích đất.',
      'Ước lượng diện tích phòng học, sân trường theo mét vuông và héc-ta.',
    ],
    skill: {
      title: 'Ki-lô-mét vuông và héc-ta',
      method: 'Mỗi bậc diện tích gấp 100 lần bậc liền sau; riêng ha với m² gấp 10 000 lần.',
      examples: [
        { question: '2 km² bằng bao nhiêu ha?', solution: '200 ha.' },
        { question: '3 ha bằng bao nhiêu mét vuông?', solution: '30 000 m².' },
      ],
    },
    mistakes: [
      { wrong: '1 ha = 100 m².', why: 'Nhầm hệ số 100 của dm².', fix: '1 ha = 10 000 m².' },
      {
        wrong: '1 km² = 1 000 ha.',
        why: 'Cạnh gấp 1 000 lần thì diện tích gấp 1 000 000 lần mét vuông.',
        fix: '1 km² = 100 ha.',
      },
    ],
    visuals: [
      {
        preset: 'unit-ladder',
        params: { chain: ['km²', 'ha', 'm²'] },
        caption: 'Bậc thang diện tích: 1 km² = 100 ha, 1 ha = 10 000 m².',
        alt: 'Thang quy đổi km² ha m²',
      },
      {
        preset: 'grid-area',
        params: { length: 10, width: 6 },
        caption: 'Lưới ô vuông minh họa diện tích đất.',
        alt: 'Lưới ô vuông diện tích',
      },
    ],
    manipulatives: [
      {
        id: 'measurement-scale',
        title: 'Bậc thang diện tích',
        prompt: 'Chọn số đo và quy đổi giữa km², ha, m².',
        initialConfig: {
          value: 200,
          min: 0,
          max: 1000,
          step: 1,
          unit: 'ha',
          mode: 'ladder',
          chain: ['km²', 'ha', 'm²'],
          label: 'Diện tích',
        },
        tasks: ['Đổi 2 km² ra ha.', 'Đổi 3 ha ra m².', 'So sánh hai cách đổi.'],
      },
      {
        id: 'geometry-area',
        title: 'Lưới ô vuông diện tích',
        prompt: 'Kéo kích thước hình để đếm ô vuông 1 cm².',
        initialConfig: { mode: 'grid', length: 10, width: 6 },
        tasks: ['Xếp hình 10 × 6.', 'Đọc diện tích.', 'Đọc chu vi.'],
      },
    ],
    generatorIds: ['g5-area-unit', 'g5-convert-area'],
  },
  {
    objectives: [
      'Thực hiện cộng, trừ số thập phân: đặt tính thẳng dấu phẩy, thẳng hàng phần mười, phần trăm.',
      'Nhân, chia số thập phân với số tự nhiên; chuyển dấu phẩy khi nhân, chia với 10, 100, 1 000.',
      'Kiểm tra kết quả phép tính thập phân bằng ước lượng và phép tính ngược.',
    ],
    skill: {
      title: 'Bốn phép tính với số thập phân',
      method:
        'Cộng trừ căn thẳng dấu phẩy; nhân đếm chữ số thập phân để đặt dấu phẩy; chia cho 10/100/1000 dịch dấu phẩy sang trái.',
      examples: [
        { question: 'Tính 3,47 + 2,5.', solution: '5,97.' },
        { question: 'Tính 4,6 × 10.', solution: '46.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đặt 3,47 + 2,5 lệch dấu phẩy.',
        why: 'Chưa căn thẳng hàng phần mười.',
        fix: 'Viết 2,50 thẳng cột rồi cộng.',
      },
      {
        wrong: '4,6 × 10 = 4,60.',
        why: 'Nhân với 10 phải dịch dấu phẩy sang phải.',
        fix: '4,6 × 10 = 46.',
      },
    ],
    visuals: [
      {
        preset: 'vertical-decimal',
        params: { a: 3.47, b: 2.5, op: '+' },
        caption: 'Đặt thẳng dấu phẩy khi cộng số thập phân.',
        alt: 'Phép cộng số thập phân đặt thẳng dấu phẩy',
      },
      {
        preset: 'decimal-line',
        params: { min: 0, max: 10, value: 4.6 },
        caption: 'Dịch chuyển trên tia số khi nhân với 10.',
        alt: 'Tia số thập phân đánh dấu 4,6',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính thập phân',
        prompt: 'Nhập số thập phân và chọn phép tính để kiểm tra.',
        initialConfig: { a: 3.47, b: 2.5, op: '+' },
        tasks: ['Tính 3,47 + 2,5.', 'Nhân với 10.', 'Chia cho 10.'],
      },
      {
        id: 'number-line',
        title: 'Dịch dấu phẩy trên tia số',
        prompt: 'Kéo trên tia số thập phân để thấy nhân, chia với 10.',
        initialConfig: { min: 0, max: 100, step: 0.1, value: 4.6, decimals: 1 },
        tasks: ['Chọn 4,6.', 'Nhân 10 được 46.', 'Chia 10 được 0,46.'],
      },
    ],
    generatorIds: [
      'g5-decimal-add',
      'g5-decimal-sub',
      'g5-decimal-mul',
      'g5-decimal-div',
      'g5-decimal-shift',
    ],
  },
  {
    objectives: [
      'Tính diện tích hình tam giác bằng đáy nhân chiều cao chia 2.',
      'Tính diện tích hình thang bằng tổng hai đáy nhân chiều cao chia 2; tính chu vi và diện tích hình tròn với π = 3,14.',
      'Cắt ghép, đo vẽ hình và giải bài toán diện tích hình ghép đơn giản.',
    ],
    skill: {
      title: 'Diện tích tam giác, thang, tròn',
      method:
        'Gấp đôi hình tam giác thành hình bình hành; hình thang nhân đôi thành hình bình hành; tròn dùng bán kính.',
      examples: [
        { question: 'Tam giác đáy 8 cm, cao 5 cm. Diện tích?', solution: '20 cm².' },
        { question: 'Tròn bán kính 3 cm. Chu vi?', solution: '18,84 cm.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Quên chia 2 khi tính diện tích tam giác.',
        why: 'Công thức là đáy × cao : 2.',
        fix: '8 × 5 : 2 = 20 cm².',
      },
      {
        wrong: 'Nhầm chu vi với diện tích hình tròn.',
        why: 'Chu vi đo độ dài viền, diện tích đo bề mặt.',
        fix: 'Chu vi: 2 × 3,14 × r; Diện tích: 3,14 × r × r.',
      },
    ],
    visuals: [
      {
        preset: 'triangle-area',
        params: { base: 8, height: 5 },
        caption: 'Tam giác đáy 8 cm, chiều cao 5 cm.',
        alt: 'Hình tam giác có đáy và chiều cao',
      },
      {
        preset: 'circle-area',
        params: { radius: 3 },
        caption: 'Hình tròn bán kính 3 cm với chu vi và diện tích.',
        alt: 'Hình tròn bán kính 3 cm',
      },
    ],
    manipulatives: [
      {
        id: 'geometry-area',
        title: 'Cắt ghép diện tích',
        prompt: 'Kéo đáy và chiều cao để tính diện tích tam giác, hình thang.',
        initialConfig: { mode: 'triangle', length: 8, width: 5 },
        tasks: ['Chọn tam giác 8 × 5.', 'Đổi sang hình thang.', 'Đọc diện tích tròn nếu có.'],
      },
      {
        id: 'geometry-area',
        title: 'Hình tròn chu vi diện tích',
        prompt: 'Chọn bán kính để tính chu vi và diện tích hình tròn.',
        initialConfig: { mode: 'circle', radius: 3 },
        tasks: ['Chọn bán kính 3 cm.', 'Đọc chu vi.', 'Đọc diện tích.'],
      },
    ],
    generatorIds: ['g5-triangle-area', 'g5-trapezoid-area', 'g5-circle-measure'],
  },
  {
    objectives: [
      'Hệ thống số thập phân, bốn phép tính với số thập phân và diện tích các hình đã học ở học kì 1.',
      'Nhận biết các lỗi hay gặp về dấu phẩy và đơn vị diện tích.',
      'Giải bài toán tổng hợp có số thập phân và hình học ở học kì 1.',
    ],
    skill: {
      title: 'Ôn tập tổng hợp học kì 1 Lớp 5',
      method: 'Kiểm tra đơn vị và dấu phẩy trước khi tính; ước lượng kết quả để đối chiếu.',
      examples: [
        { question: 'Tính 12,5 × 4.', solution: '50.' },
        { question: 'Tam giác đáy 6, cao 4. Diện tích?', solution: '12.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đặt sai dấu phẩy khi nhân số thập phân.',
        why: 'Chưa đếm tổng chữ số thập phân.',
        fix: 'Đếm chữ số sau dấu phẩy ở hai thừa số.',
      },
      {
        wrong: 'Ghi diện tích bằng cm thay vì cm².',
        why: 'Diện tích dùng đơn vị vuông.',
        fix: 'Ghi cm² sau diện tích.',
      },
    ],
    visuals: [
      {
        preset: 'decimal-line',
        params: { min: 0, max: 10, value: 5 },
        caption: 'Ôn tia số thập phân cuối học kì 1.',
        alt: 'Tia số thập phân đến 10',
      },
      {
        preset: 'trapezoid-area',
        params: { base1: 6, base2: 4, height: 5 },
        caption: 'Ôn diện tích hình thang.',
        alt: 'Hình thang hai đáy và chiều cao',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Ôn đặt tính thập phân',
        prompt: 'Nhập số thập phân để ôn bốn phép tính.',
        initialConfig: { a: 12.5, b: 4, op: '×' },
        tasks: ['Tính 12,5 × 4.', 'Thử phép cộng.', 'Kiểm tra dấu phẩy.'],
      },
      {
        id: 'geometry-area',
        title: 'Ôn diện tích hình phẳng',
        prompt: 'Kéo kích thước để tính diện tích tam giác, thang, tròn.',
        initialConfig: { mode: 'triangle', length: 6, width: 4 },
        tasks: ['Tính diện tích tam giác.', 'Đổi hình thang.', 'Kiểm tra đơn vị.'],
      },
    ],
    generatorIds: ['g5-decimal-add', 'g5-decimal-mul', 'g5-triangle-area', 'g5-circle-measure'],
  },
  {
    objectives: [
      'Hiểu tỉ số của hai số và tỉ số phần trăm; tìm tỉ số phần trăm của hai số.',
      'Tìm giá trị phần trăm của một số; giải bài toán tổng và hiệu với tỉ số.',
      'Đọc tỉ lệ bản đồ và quy đổi độ dài thật; dùng máy tính cầm tay kiểm tra kết quả.',
    ],
    skill: {
      title: 'Tỉ số và tỉ số phần trăm',
      method:
        'Tỉ số phần trăm = số thứ nhất : số thứ hai × 100; bài toán tổng–tỉ chia tổng theo số phần.',
      examples: [
        { question: 'Tìm 20% của 150.', solution: '30.' },
        { question: 'Tổng 90, tỉ số 1 : 2. Tìm hai số.', solution: '30 và 60.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Tìm 20% của 150 bằng 20 × 150.',
        why: 'Quên chia cho 100.',
        fix: '150 × 20 : 100 = 30.',
      },
      {
        wrong: 'Đọc tỉ lệ 1 : 100 000 là 1 cm bằng 1 m.',
        why: '1 cm bản đồ ứng với 100 000 cm thật = 1 km.',
        fix: 'Nhân độ dài bản đồ với mẫu số rồi đổi đơn vị.',
      },
    ],
    visuals: [
      {
        preset: 'percent-grid',
        params: { percent: 25 },
        caption: 'Lưới 100 ô: 25 ô tô màu biểu diễn 25%.',
        alt: 'Lưới 100 ô tô 25 phần trăm',
      },
      {
        preset: 'ratio-bars',
        params: { parts: [1, 2], total: 90 },
        caption: 'Sơ đồ đoạn thẳng tỉ số 1 : 2 với tổng 90.',
        alt: 'Sơ đồ tỉ số hai đoạn thẳng',
      },
    ],
    manipulatives: [
      {
        id: 'fraction-visualizer',
        title: 'Lưới phần trăm',
        prompt: 'Tô màu lưới 100 ô để biểu diễn tỉ số phần trăm.',
        initialConfig: { mode: 'percent', percent: 20 },
        tasks: ['Tô 20%.', 'Đọc phân số thập phân.', 'Tìm 20% của 150.'],
      },
      {
        id: 'measurement-scale',
        title: 'Tỉ lệ bản đồ',
        prompt: 'Chọn độ dài bản đồ để quy đổi độ dài thật.',
        initialConfig: { value: 5, min: 0, max: 20, step: 1, unit: 'cm', label: 'Độ dài bản đồ' },
        tasks: ['Đo 5 cm trên bản đồ.', 'Đổi ra 5 km thật.', 'Kiểm tra tỉ lệ.'],
      },
    ],
    generatorIds: [
      'g5-percent-of',
      'g5-percent-ratio',
      'g5-ratio-sum',
      'g5-ratio-diff',
      'g5-map-scale',
    ],
  },
  {
    objectives: [
      'Nhận biết thể tích của một hình qua số khối lập phương đơn vị 1 cm³.',
      'Quy đổi xăng-ti-mét khối, đề-xi-mét khối, mét khối; 1 dm³ = 1 lít.',
      'Ước lượng thể tích hộp giấy và bình nước theo dm³ và lít.',
    ],
    skill: {
      title: 'Thể tích và đơn vị đo thể tích',
      method:
        'Mỗi bậc thể tích gấp 1 000 lần bậc liền sau; đếm khối lập phương đơn vị lấp đầy hình.',
      examples: [
        { question: '2 dm³ bằng bao nhiêu cm³?', solution: '2 000 cm³.' },
        { question: 'Hình hộp 2 × 3 × 4 khối có thể tích?', solution: '24 cm³.' },
      ],
    },
    mistakes: [
      {
        wrong: '1 dm³ = 100 cm³.',
        why: 'Thể tích gấp 1 000 lần khi cạnh gấp 10.',
        fix: '1 dm³ = 1 000 cm³.',
      },
      {
        wrong: 'Đếm thiếu lớp khối khi tính thể tích.',
        why: 'Chỉ đếm một lớp đáy.',
        fix: 'Nhân số khối một lớp với số lớp chiều cao.',
      },
    ],
    visuals: [
      {
        preset: 'unit-cubes',
        params: { length: 3, width: 2, height: 2 },
        caption: 'Xếp khối lập phương 1 cm³ lấp đầy hình hộp.',
        alt: 'Hình hộp xếp từ khối lập phương đơn vị',
      },
      {
        preset: 'solid',
        params: { type: 'cube' },
        caption: 'Khối lập phương là khối dùng làm đơn vị thể tích.',
        alt: 'Khối lập phương',
      },
    ],
    manipulatives: [
      {
        id: 'solid-3d-net',
        title: 'Khai triển và khối đơn vị',
        prompt: 'Mở hình khai triển và đếm khối lập phương đơn vị.',
        initialConfig: { mode: 'cubes', length: 3, width: 2, height: 2 },
        tasks: ['Đếm khối một lớp.', 'Nhân số lớp.', 'Đọc thể tích cm³.'],
      },
      {
        id: 'measurement-scale',
        title: 'Quy đổi thể tích',
        prompt: 'Chọn số đo để đổi dm³, cm³, m³.',
        initialConfig: {
          value: 2000,
          min: 0,
          max: 10000,
          step: 1000,
          unit: 'cm³',
          mode: 'ladder',
          chain: ['m³', 'dm³', 'cm³'],
          label: 'Thể tích',
        },
        tasks: ['Đổi 2 dm³ ra cm³.', 'Đổi 1 m³ ra dm³.', 'So sánh hai số đo.'],
      },
    ],
    generatorIds: ['g5-volume-unit', 'g5-count-cubes'],
  },
  {
    objectives: [
      'Nhận biết hình khai triển của hình hộp chữ nhật và hình lập phương.',
      'Tính diện tích xung quanh, toàn phần và thể tích hình hộp chữ nhật, hình lập phương.',
      'Ước lượng và đo thể tích đồ vật trong thực tế.',
    ],
    skill: {
      title: 'Diện tích và thể tích hình khối',
      method:
        'Vẽ lưới 6 mặt; xung quanh bằng chu vi đáy nhân chiều cao; toàn phần cộng thêm hai đáy.',
      examples: [
        { question: 'Hộp 4 × 3 × 2. Thể tích?', solution: '24.' },
        { question: 'Lập phương cạnh 5. Toàn phần?', solution: '150.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Tính toàn phần thiếu hai mặt đáy.',
        why: 'Chỉ tính xung quanh.',
        fix: 'Toàn phần = xung quanh + 2 × diện tích đáy.',
      },
      {
        wrong: 'Diện tích ghi đơn vị cm³.',
        why: 'Diện tích bề mặt dùng cm².',
        fix: 'Ghi cm² cho diện tích, cm³ cho thể tích.',
      },
    ],
    visuals: [
      {
        preset: 'cuboid',
        params: { type: 'cuboid' },
        caption: 'Hình hộp chữ nhật với ba kích thước dài, rộng, cao.',
        alt: 'Hình hộp chữ nhật',
      },
      {
        preset: 'unit-cubes',
        params: { length: 4, width: 3, height: 2 },
        caption: 'Đếm khối đơn vị để thấy thể tích hình hộp.',
        alt: 'Hình hộp xếp khối đơn vị',
      },
    ],
    manipulatives: [
      {
        id: 'solid-3d-net',
        title: 'Mở hình khai triển',
        prompt: 'Trượt để mở sáu mặt của hình hộp và hình lập phương.',
        initialConfig: { mode: 'net', length: 4, width: 3, height: 2 },
        tasks: ['Mở hình hộp.', 'Đếm sáu mặt.', 'Tính thể tích.'],
      },
      {
        id: 'solid-3d-net',
        title: 'Đếm khối lập phương',
        prompt: 'Xếp khối đơn vị theo lớp để tính thể tích.',
        initialConfig: { mode: 'cubes', length: 4, width: 3, height: 2 },
        tasks: ['Đếm một lớp.', 'Nhân số lớp.', 'Đọc thể tích.'],
      },
    ],
    generatorIds: ['g5-cuboid-measure', 'g5-cube-measure', 'g5-count-cubes'],
  },
  {
    objectives: [
      'Đọc bảng đơn vị đo thời gian; cộng, trừ, nhân, chia số đo thời gian.',
      'Tính vận tốc, quãng đường, thời gian của chuyển động đều.',
      'Giải bài toán hai chuyển động ngược chiều gặp nhau và đổi đơn vị km/giờ với m/giây.',
    ],
    skill: {
      title: 'Thời gian, vận tốc và chuyển động đều',
      method: 'Đổi về cùng một đơn vị phút hoặc giờ; quãng đường = vận tốc × thời gian.',
      examples: [
        { question: 'Vận tốc 40 km/giờ đi 3 giờ được bao nhiêu km?', solution: '120 km.' },
        { question: '1 giờ 30 phút bằng bao nhiêu phút?', solution: '90 phút.' },
      ],
    },
    mistakes: [
      {
        wrong: '1 giờ 30 phút cộng thẳng thành 1 giờ 90 phút.',
        why: 'Chưa đổi 60 phút thành 1 giờ.',
        fix: '90 phút = 1 giờ 30 phút.',
      },
      {
        wrong: 'Tính quãng đường bằng vận tốc chia thời gian.',
        why: 'Nhầm công thức.',
        fix: 's = v × t.',
      },
    ],
    visuals: [
      {
        preset: 'motion-diagram',
        params: { distance: 120, v1: 40, v2: 30 },
        caption: 'Hai xe ngược chiều tiến lại gần điểm gặp nhau.',
        alt: 'Sơ đồ hai xe ngược chiều',
      },
      {
        preset: 'clock-face',
        params: { hour: 7, minute: 30 },
        caption: 'Đồng hồ hỗ trợ đọc số đo thời gian.',
        alt: 'Đồng hồ chỉ 7 giờ 30 phút',
      },
    ],
    manipulatives: [
      {
        id: 'motion-chart',
        title: 'Đường đua hai xe',
        prompt: 'Kéo thời gian để xem hai xe ngược chiều gặp nhau lúc nào.',
        initialConfig: { mode: 'race', distance: 140, v1: 40, v2: 30 },
        tasks: ['Chạy 1 giờ.', 'Tìm thời điểm gặp.', 'Đọc quãng đường mỗi xe.'],
      },
      {
        id: 'motion-chart',
        title: 'Một vật chuyển động đều',
        prompt: 'Kéo thời gian để thấy quãng đường tăng theo vận tốc.',
        initialConfig: { mode: 'motion', speed: 40 },
        tasks: ['Chạy 2 giờ.', 'Đọc quãng đường.', 'Đổi vận tốc.'],
      },
    ],
    generatorIds: ['g5-time-addsub', 'g5-time-muldiv', 'g5-speed', 'g5-meeting'],
  },
  {
    objectives: [
      'Đọc biểu đồ hình quạt tròn và quy đổi tỉ số phần trăm thành số lượng.',
      'Tính tỉ số của số lần lặp lại một sự kiện so với tổng số lần thử.',
      'Thu thập, phân loại số liệu và biểu diễn trên biểu đồ quạt tròn.',
    ],
    skill: {
      title: 'Biểu đồ quạt tròn và tỉ số lặp lại',
      method: 'Phần quạt tỉ lệ với tỉ số phần trăm; số lượng = tổng × tỉ số phần trăm.',
      examples: [
        { question: 'Quạt chiếm 25% trong 40 bạn. Có mấy bạn?', solution: '10 bạn.' },
        { question: 'Thử 20 lần, ra mặt ngửa 12 lần. Tỉ số là?', solution: '12/20.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc phần quạt lớn nhất là phần trăm lớn nhất mà không nhìn chú thích.',
        why: 'Chưa đối chiếu màu với chú thích.',
        fix: 'Đọc chú thích rồi mới kết luận.',
      },
      {
        wrong: 'Viết tỉ số lặp lại ngược tử số và mẫu số.',
        why: 'Tử là số lần sự kiện, mẫu là tổng số lần thử.',
        fix: 'Viết số lần xảy ra : tổng số lần thử.',
      },
    ],
    visuals: [
      {
        preset: 'pie-chart',
        params: { data: pieData },
        caption: 'Biểu đồ hình quạt tròn tỉ số phần trăm các môn học.',
        alt: 'Biểu đồ hình quạt tròn các môn học',
      },
      {
        preset: 'bar-chart',
        params: { data: pieData.map((row) => ({ label: row.label, count: row.percent })) },
        caption: 'Đổi biểu đồ quạt sang cột để so sánh dễ hơn.',
        alt: 'Biểu đồ cột tỉ số phần trăm',
      },
    ],
    manipulatives: [
      {
        id: 'motion-chart',
        title: 'Biểu đồ quạt tròn tương tác',
        prompt: 'Chạm từng phần quạt để xem tỉ số phần trăm và số lượng.',
        initialConfig: { mode: 'pie', data: pieData, total: 40 },
        tasks: ['Chạm phần Toán.', 'Đọc 30%.', 'Tính số bạn tương ứng.'],
      },
      {
        id: 'motion-chart',
        title: 'Thử nghiệm lặp lại',
        prompt: 'Tung đồng xu nhiều lần và ghi tỉ số xuất hiện.',
        initialConfig: { mode: 'probability', tool: 'coin' },
        tasks: ['Tung 10 lần.', 'Đếm mặt ngửa.', 'Viết tỉ số.'],
      },
    ],
    generatorIds: ['g5-pie-read', 'g5-percent-ratio', 'g5-probability-ratio'],
  },
  {
    objectives: [
      'Hệ thống số tự nhiên, phân số, số thập phân và tỉ số phần trăm cuối bậc Tiểu học.',
      'Vận dụng diện tích, thể tích hình học, đo lường và chuyển động đều để giải bài toán tổng hợp.',
      'Chuẩn bị vững vàng chuyển lên Lớp 6 với số thập phân, tỉ số và hình học.',
    ],
    skill: {
      title: 'Tổng hợp cuối năm Lớp 5',
      method:
        'Phân loại dạng toán theo tín hiệu đề bài, chọn công thức phù hợp và kiểm tra đơn vị.',
      examples: [
        { question: 'Tìm 75% của 200.', solution: '150.' },
        { question: 'Xe 50 km/giờ đi 4 giờ được bao nhiêu km?', solution: '200 km.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Chọn nhầm công thức diện tích và thể tích.',
        why: 'Chưa xác định hình phẳng hay hình khối.',
        fix: 'Hình phẳng dùng cm², hình khối dùng cm³.',
      },
      {
        wrong: 'Không đổi đơn vị trước khi tính chuyển động.',
        why: 'Vận tốc và thời gian khác hệ đơn vị.',
        fix: 'Đổi tất cả về km và giờ hoặc m và giây.',
      },
    ],
    visuals: [
      {
        preset: 'pie-chart',
        params: { data: pieData },
        caption: 'Ôn biểu đồ hình quạt tròn cuối năm.',
        alt: 'Biểu đồ hình quạt tròn',
      },
      {
        preset: 'motion-diagram',
        params: { distance: 200, v1: 50, v2: 30 },
        caption: 'Ôn chuyển động đều hai xe ngược chiều.',
        alt: 'Sơ đồ chuyển động ngược chiều',
      },
    ],
    manipulatives: [
      {
        id: 'motion-chart',
        title: 'Ôn chuyển động đều',
        prompt: 'Kéo thời gian để ôn vận tốc, quãng đường, thời gian.',
        initialConfig: { mode: 'race', distance: 200, v1: 50, v2: 30 },
        tasks: ['Chạy đến khi gặp nhau.', 'Đọc thời gian gặp.', 'Kiểm tra quãng đường.'],
      },
      {
        id: 'solid-3d-net',
        title: 'Ôn thể tích hình khối',
        prompt: 'Mở khai triển và đếm khối để tính diện tích, thể tích.',
        initialConfig: { mode: 'net', length: 5, width: 4, height: 3 },
        tasks: ['Mở hình hộp.', 'Tính thể tích.', 'Tính toàn phần.'],
      },
    ],
    generatorIds: [
      'g5-decimal-add',
      'g5-percent-of',
      'g5-speed',
      'g5-cuboid-measure',
      'g5-pie-read',
    ],
  },
];
