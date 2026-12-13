import { chapter1 as ch1, chapter2 as ch2, chapter3 as ch3 } from './builders-a.mjs';
import { chapter4 as ch4, chapter5 as ch5, chapter6 as ch6 } from './builders-b.mjs';
import {
  chapter8 as ch8,
  chapter9 as ch9,
  chapter10 as ch10,
  chapter11 as ch11,
  chapter12 as ch12,
  chapter13 as ch13,
} from './builders-c.mjs';

const ch7 = [...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6];
const ch14 = [
  ...ch1,
  ...ch2,
  ...ch3,
  ...ch4,
  ...ch5,
  ...ch6,
  ...ch8,
  ...ch9,
  ...ch10,
  ...ch11,
  ...ch12,
  ...ch13,
];

const graphData = [
  { label: 'Xoài', count: 6 },
  { label: 'Táo', count: 4 },
  { label: 'Chuối', count: 5 },
];

export const chapterContent = [
  {
    objectives: [
      'Đọc, viết, phân tích được các số trong phạm vi 100 theo chục và đơn vị.',
      'So sánh được các số và thực hiện cộng, trừ không nhớ trong phạm vi 100.',
      'Giải được bài toán hơn, kém nhau một số đơn vị.',
    ],
    skill: {
      title: 'Đọc, viết và so sánh số',
      method: 'Phân tích số theo chục và đơn vị, sau đó so sánh từ hàng chục đến hàng đơn vị.',
      examples: [
        { question: 'Viết số 74 thành tổng các chục và đơn vị.', solution: '74 = 70 + 4.' },
        { question: 'So sánh 68 và 86.', solution: '6 chục bé hơn 8 chục nên 68 < 86.' },
      ],
    },
    mistakes: [
      {
        wrong: 'So sánh 68 và 86 bằng hàng đơn vị trước.',
        why: 'Số có hai chữ số phải so sánh từ hàng chục.',
        fix: 'So hàng chục trước, nếu bằng nhau mới so hàng đơn vị.',
      },
      { wrong: 'Viết 53 = 5 + 3.', why: '5 là 5 chục, tức 50.', fix: 'Viết 53 = 50 + 3.' },
    ],
    visuals: [
      {
        preset: 'number-line',
        params: { min: 0, max: 100, value: 45 },
        caption: 'Tia số từ 0 đến 100 giúp em tìm số liền trước, số liền sau.',
        alt: 'Tia số từ 0 đến 100 có đánh dấu số 45',
      },
      {
        preset: 'place-value',
        params: { value: 68 },
        caption: 'Số 68 gồm 6 chục và 8 đơn vị.',
        alt: 'Mô hình chục và đơn vị của số 68',
      },
    ],
    manipulatives: [
      {
        id: 'number-line',
        title: 'Tia số 0 – 100',
        prompt: 'Kéo chấm tròn để tìm số liền trước và số liền sau của một số.',
        initialConfig: { min: 0, max: 100, value: 45 },
        tasks: ['Chọn số 45.', 'Tìm số liền trước 45.', 'Tìm số liền sau 45.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Chục và đơn vị',
        prompt: 'Nhập một số có hai chữ số để xem số đó gồm mấy chục, mấy đơn vị.',
        initialConfig: { value: 68 },
        tasks: ['Nhập 68.', 'Đọc số chục và số đơn vị.', 'Thử với số 53.'],
      },
    ],
    generatorIds: ['g2-add-100', 'g2-sub-100', 'g2-compare-100', 'g2-next-prev-100'],
    pool: ch1,
  },
  {
    objectives: [
      'Thực hiện được phép cộng, phép trừ qua 10 trong phạm vi 20 bằng cách tách số.',
      'Thuộc bảng cộng, bảng trừ qua 10.',
      'Giải được bài toán thêm, bớt, nhiều hơn, ít hơn một số đơn vị.',
    ],
    skill: {
      title: 'Tính nhẩm qua 10',
      method: 'Tách số thứ hai để làm tròn 10 rồi cộng hoặc trừ tiếp.',
      examples: [
        { question: 'Tính 8 + 5.', solution: '8 + 5 = 8 + 2 + 3 = 10 + 3 = 13.' },
        { question: 'Tính 13 - 5.', solution: '13 - 5 = 13 - 3 - 2 = 10 - 2 = 8.' },
      ],
    },
    mistakes: [
      {
        wrong: '8 + 5 = 12 vì đếm thiếu.',
        why: 'Chưa tách đúng để làm tròn 10.',
        fix: '8 + 2 = 10, 10 + 3 = 13.',
      },
      {
        wrong: '13 - 5 = 9 vì trừ 4.',
        why: 'Tách số trừ chưa đúng.',
        fix: '13 - 3 = 10, 10 - 2 = 8.',
      },
    ],
    visuals: [
      {
        preset: 'ten-frame',
        params: { count: 8 },
        caption: 'Khung 10 ô giúp em thấy 8 cần thêm 2 để đủ 10.',
        alt: 'Khung 10 ô có 8 chấm tròn',
      },
      {
        preset: 'number-line',
        params: { min: 0, max: 20, value: 13 },
        caption: 'Tia số 0 – 20 minh họa các bước nhảy qua 10.',
        alt: 'Tia số từ 0 đến 20 có đánh dấu số 13',
      },
    ],
    manipulatives: [
      {
        id: 'counting-board',
        title: 'Hai khung 10 ô',
        prompt: 'Bấm để đặt số chấm tròn, quan sát khi nào đủ 10.',
        initialConfig: { count: 8, max: 20 },
        tasks: ['Đặt 8 chấm.', 'Thêm 5 chấm.', 'Đếm tất cả số chấm.'],
      },
      {
        id: 'number-line',
        title: 'Nhảy trên tia số',
        prompt: 'Kéo chấm tròn để nhảy từng bước qua mốc 10.',
        initialConfig: { min: 0, max: 20, value: 13 },
        tasks: ['Bắt đầu ở 8.', 'Nhảy thêm 5 bước.', 'Đọc số dừng lại.'],
      },
    ],
    generatorIds: ['g2-add-20', 'g2-sub-20', 'g2-add-sub-20-mixed'],
    pool: ch2,
  },
  {
    objectives: [
      'Nhận biết được đơn vị đo khối lượng ki-lô-gam và dung tích lít.',
      'Đọc, viết được số đo kèm đơn vị kg, l.',
      'Thực hiện được cộng, trừ các số đo cùng đơn vị.',
    ],
    skill: {
      title: 'Đo khối lượng và dung tích',
      method: 'Chỉ cộng, trừ các số đo cùng đơn vị và giữ nguyên đơn vị ở kết quả.',
      examples: [
        { question: 'Tính 3 kg + 2 kg.', solution: '3 + 2 = 5, viết 5 kg.' },
        { question: 'Tính 7 l - 4 l.', solution: '7 - 4 = 3, viết 3 l.' },
      ],
    },
    mistakes: [
      {
        wrong: '3 kg + 2 l = 5 kg.',
        why: 'Không cộng hai đại lượng khác đơn vị.',
        fix: 'Chỉ cộng kg với kg, l với l.',
      },
      {
        wrong: 'Viết kết quả 5 mà quên đơn vị.',
        why: 'Số đo cần có đơn vị đi kèm.',
        fix: 'Viết 5 kg hoặc 5 l tùy bài.',
      },
    ],
    visuals: [
      {
        preset: 'balance',
        params: { left: '3 kg', right: '2 kg' },
        caption: 'Cân đĩa giúp so sánh khối lượng hai vật.',
        alt: 'Cân đĩa có 3 kg và 2 kg',
      },
      {
        preset: 'ruler',
        params: { value: 4, max: 10, unit: 'l' },
        caption: 'Ca đong chia vạch đến 10 lít.',
        alt: 'Ca đong nước chia vạch đến 10 lít',
      },
    ],
    manipulatives: [
      {
        id: 'measurement-scale',
        title: 'Cân đồ vật (kg)',
        prompt: 'Kéo thanh trượt để chọn khối lượng rồi đọc số đo.',
        initialConfig: { value: 3, min: 0, max: 10, unit: 'kg', label: 'Khối lượng' },
        tasks: ['Chọn 3 kg.', 'Chọn 5 kg.', 'So sánh hai số đo.'],
      },
      {
        id: 'measurement-scale',
        title: 'Ca đong nước (l)',
        prompt: 'Kéo thanh trượt để đong nước rồi đọc số lít.',
        initialConfig: { value: 4, min: 0, max: 10, unit: 'l', label: 'Dung tích' },
        tasks: ['Đong 4 l.', 'Đong thêm 2 l.', 'Đọc kết quả.'],
      },
    ],
    generatorIds: ['g2-add-20', 'g2-sub-20'],
    pool: ch3,
  },
  {
    objectives: [
      'Thực hiện được cộng, trừ có nhớ trong phạm vi 100.',
      'Đặt tính thẳng cột, nhớ đúng 1 chục khi cộng và mượn đúng 1 chục khi trừ.',
      'Tìm được số chưa biết trong phép cộng, phép trừ.',
    ],
    skill: {
      title: 'Đặt tính có nhớ',
      method:
        'Đặt tính thẳng hàng, tính từ phải sang trái; nhớ 1 sang hàng chục hoặc mượn 1 chục khi trừ.',
      examples: [
        { question: 'Tính 27 + 6.', solution: '7 + 6 = 13, viết 3 nhớ 1; 2 + 1 = 3. Kết quả 33.' },
        {
          question: 'Tính 42 - 7.',
          solution: '2 không trừ được 7, mượn 1 chục: 12 - 7 = 5; 3 chục còn 3. Kết quả 35.',
        },
      ],
    },
    mistakes: [
      {
        wrong: '27 + 6 = 23 vì quên nhớ 1.',
        why: '7 + 6 = 13 phải nhớ 1 sang hàng chục.',
        fix: 'Viết 3 nhớ 1, lấy 2 + 1 = 3.',
      },
      {
        wrong: '42 - 7 = 45 vì lấy 7 - 2.',
        why: 'Khi trừ phải mượn 1 chục, không lấy số trừ trừ ngược.',
        fix: 'Mượn 1 chục: 12 - 7 = 5.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 38, b: 25, op: '+' },
        caption: 'Đặt tính thẳng cột chục – đơn vị.',
        alt: 'Phép tính 38 cộng 25 đặt thẳng cột',
      },
      {
        preset: 'place-value',
        params: { value: 47 },
        caption: 'Mô hình 4 chục 7 đơn vị hỗ trợ khi mượn, nhớ.',
        alt: 'Mô hình chục và đơn vị của số 47',
      },
    ],
    manipulatives: [
      {
        id: 'base-ten-blocks',
        title: 'Đổi 10 đơn vị thành 1 chục',
        prompt: 'Nhập số để thấy 10 ô đơn vị đổi thành 1 thanh chục.',
        initialConfig: { value: 47 },
        tasks: ['Nhập 47.', 'Đổi 10 đơn vị thành 1 chục.', 'Thử với 35.'],
      },
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính cộng, trừ',
        prompt: 'Nhập hai số để kiểm tra kết quả đặt tính.',
        initialConfig: { a: 38, b: 25 },
        tasks: ['Tính 38 + 25.', 'Đổi thành phép trừ.', 'Kiểm tra lại kết quả.'],
      },
    ],
    generatorIds: ['g2-add-carry-100', 'g2-sub-carry-100', 'g2-add-sub-100-mixed'],
    pool: ch4,
  },
  {
    objectives: [
      'Nhận biết được điểm, đoạn thẳng, đường thẳng, đường cong, đường gấp khúc, hình tứ giác.',
      'Kiểm tra được ba điểm thẳng hàng.',
      'Tính được độ dài đường gấp khúc.',
    ],
    skill: {
      title: 'Nhận dạng hình và tính độ dài',
      method: 'Quan sát số cạnh, số đỉnh; tính độ dài đường gấp khúc bằng tổng các đoạn thẳng.',
      examples: [
        {
          question: 'Đường gấp khúc gồm 3 đoạn dài 4 cm, 5 cm, 6 cm. Tính độ dài.',
          solution: '4 + 5 + 6 = 15 cm.',
        },
        { question: 'Hình tứ giác có mấy cạnh?', solution: 'Hình tứ giác có 4 cạnh và 4 đỉnh.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Tính độ dài đường gấp khúc bằng cách nhân các đoạn.',
        why: 'Độ dài đường gấp khúc là tổng các đoạn.',
        fix: 'Cộng lần lượt độ dài từng đoạn.',
      },
      {
        wrong: 'Cho rằng đường thẳng chỉ kéo dài một phía.',
        why: 'Đường thẳng kéo dài mãi về hai phía.',
        fix: 'Phân biệt tia (một phía) và đường thẳng (hai phía).',
      },
    ],
    visuals: [
      {
        preset: 'shape',
        params: { sides: 4, label: 'Hình tứ giác' },
        caption: 'Hình tứ giác có 4 cạnh và 4 đỉnh.',
        alt: 'Hình tứ giác',
      },
      {
        preset: 'broken-line',
        params: { lengths: [4, 5, 6] },
        caption: 'Đường gấp khúc gồm ba đoạn: 4 cm, 5 cm, 6 cm.',
        alt: 'Đường gấp khúc ba đoạn',
      },
    ],
    manipulatives: [
      {
        id: 'geometry-area',
        title: 'Khám phá hình phẳng',
        prompt: 'Thay đổi chiều dài, chiều rộng để quan sát hình chữ nhật.',
        initialConfig: { length: 4, width: 3 },
        tasks: ['Quan sát 4 cạnh.', 'Đếm 4 đỉnh.', 'Đổi kích thước hình.'],
      },
    ],
    generatorIds: [],
    pool: ch5,
  },
  {
    objectives: [
      'Đọc được giờ đúng, giờ hơn kém trên đồng hồ kim và đồng hồ điện tử.',
      'Biết một ngày có 24 giờ, một giờ có 60 phút.',
      'Biết số ngày trong tháng và thứ tự các ngày trong tuần.',
    ],
    skill: {
      title: 'Xem giờ và xem lịch',
      method: 'Đọc kim giờ trước, kim phút sau; mỗi số trên đồng hồ ứng với 5 phút.',
      examples: [
        {
          question: '13 giờ là mấy giờ chiều?',
          solution: '13 - 12 = 1 nên 13 giờ là 1 giờ chiều.',
        },
        { question: 'Kim dài chỉ số 6 là bao nhiêu phút?', solution: '6 × 5 = 30 phút.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc 14 giờ là 4 giờ sáng.',
        why: 'Giờ từ 13 đến 23 là giờ chiều, tối.',
        fix: 'Lấy số giờ trừ 12 rồi thêm "chiều" hoặc "tối".',
      },
      {
        wrong: 'Cho rằng tháng 2 luôn có 28 ngày.',
        why: 'Năm nhuận tháng 2 có 29 ngày.',
        fix: 'Nhớ tháng 2 có 28 hoặc 29 ngày.',
      },
    ],
    visuals: [
      {
        preset: 'clock-face',
        params: { hour: 8, minute: 30 },
        caption: 'Đồng hồ chỉ 8 giờ 30 phút.',
        alt: 'Đồng hồ chỉ 8 giờ 30 phút',
      },
      {
        preset: 'calendar',
        params: { month: 5 },
        caption: 'Tờ lịch tháng 5 có 31 ngày.',
        alt: 'Tờ lịch tháng 5',
      },
    ],
    manipulatives: [
      {
        id: 'clock-calendar',
        title: 'Đồng hồ 12 giờ và 24 giờ',
        prompt: 'Kéo kim giờ, kim phút để đọc giờ theo cả hai cách.',
        initialConfig: { hour: 8, minute: 30 },
        tasks: ['Chỉnh 8 giờ 30 phút.', 'Đổi sang 20 giờ 30 phút.', 'Đọc giờ vừa chỉnh.'],
      },
      {
        id: 'clock-calendar',
        title: 'Xem lịch tháng',
        prompt: 'Chọn tháng để xem số ngày và thứ tự các ngày trong tháng.',
        initialConfig: { hour: 8, minute: 30, month: 5, year: 2026 },
        tasks: ['Xem lịch tháng 5.', 'Đếm số ngày của tháng.', 'Tìm ngày Chủ nhật đầu tiên.'],
      },
    ],
    generatorIds: ['g2-clock'],
    pool: ch6,
  },
  {
    objectives: [
      'Hệ thống được kiến thức số, phép tính, hình học, đo lường đã học trong học kì 1.',
      'Vận dụng giải bài toán tổng hợp một bước tính.',
    ],
    skill: {
      title: 'Ôn tập tổng hợp học kì 1',
      method: 'Xác định dạng bài, chọn phép tính phù hợp rồi kiểm tra lại kết quả.',
      examples: [
        {
          question: 'Tính 38 + 25.',
          solution: '8 + 5 = 13 viết 3 nhớ 1; 3 + 2 + 1 = 6. Kết quả 63.',
        },
        { question: '5 kg + 3 kg = ?', solution: '5 + 3 = 8, viết 8 kg.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Lẫn lộn đơn vị kg và l khi cộng.',
        why: 'Hai đại lượng khác nhau không cộng trực tiếp.',
        fix: 'Kiểm tra đơn vị trước khi tính.',
      },
      {
        wrong: 'Quên nhớ khi cộng có nhớ.',
        why: 'Chưa ghi nhớ sang hàng chục.',
        fix: 'Tính từ phải sang trái và ghi nhớ rõ ràng.',
      },
    ],
    visuals: [
      {
        preset: 'number-line',
        params: { min: 0, max: 100, value: 50 },
        caption: 'Ôn lại tia số và các phép tính trong phạm vi 100.',
        alt: 'Tia số từ 0 đến 100',
      },
      {
        preset: 'ten-frame',
        params: { count: 9 },
        caption: 'Ôn lại cách làm tròn 10.',
        alt: 'Khung 10 ô có 9 chấm',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Ôn đặt tính',
        prompt: 'Nhập hai số để ôn cộng, trừ trong phạm vi 100.',
        initialConfig: { a: 38, b: 25 },
        tasks: ['Tính 38 + 25.', 'Tính 63 - 25.', 'Kiểm tra kết quả.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Ôn cấu tạo số',
        prompt: 'Nhập số để ôn chục và đơn vị.',
        initialConfig: { value: 86 },
        tasks: ['Nhập 86.', 'Đọc số chục, số đơn vị.', 'So sánh với 68.'],
      },
    ],
    generatorIds: ['g2-add-100', 'g2-sub-100', 'g2-add-carry-100'],
    pool: ch7,
  },
  {
    objectives: [
      'Hiểu phép nhân là tổng các số hạng bằng nhau, phép chia là chia đều.',
      'Thuộc bảng nhân, bảng chia 2 và 5.',
      'Giải được bài toán chia đều và chia theo nhóm.',
    ],
    skill: {
      title: 'Bảng nhân, bảng chia 2 và 5',
      method:
        'Dùng mô hình hàng × cột để hiểu phép nhân; dựa vào phép nhân để tìm kết quả phép chia.',
      examples: [
        { question: 'Tính 3 × 5.', solution: '3 nhóm, mỗi nhóm 5: 5 + 5 + 5 = 15.' },
        { question: 'Tính 15 : 5.', solution: 'Vì 3 × 5 = 15 nên 15 : 5 = 3.' },
      ],
    },
    mistakes: [
      {
        wrong: '3 × 5 = 8 vì làm phép cộng.',
        why: 'Phép nhân là tổng các số hạng bằng nhau.',
        fix: '3 × 5 = 5 + 5 + 5 = 15.',
      },
      {
        wrong: '15 : 5 = 10 vì làm phép trừ.',
        why: 'Phép chia là chia đều, không phải trừ một lần.',
        fix: 'Dựa vào 3 × 5 = 15 để có 15 : 5 = 3.',
      },
    ],
    visuals: [
      {
        preset: 'array',
        params: { rows: 3, cols: 4 },
        caption: 'Mảng 3 hàng × 4 cột có 12 chấm tròn.',
        alt: 'Mảng chấm tròn 3 hàng 4 cột',
      },
      {
        preset: 'ten-frame',
        params: { count: 10 },
        caption: 'Nhóm 10 chấm giúp học bảng nhân, chia 2 và 5.',
        alt: 'Khung 10 ô đầy chấm tròn',
      },
    ],
    manipulatives: [
      {
        id: 'multiplication-array',
        title: 'Mảng nhân và chia đều',
        prompt: 'Thay đổi số hàng, số cột để thấy phép nhân và chia đều.',
        initialConfig: { rows: 3, cols: 4 },
        tasks: ['Xếp 3 hàng, 4 cột.', 'Đọc phép nhân 3 × 4.', 'Chia 12 chấm thành 3 nhóm.'],
      },
      {
        id: 'counting-board',
        title: 'Nhóm 10 chấm',
        prompt: 'Bấm đặt chấm tròn để lập nhóm 2 và nhóm 5.',
        initialConfig: { count: 10, max: 20 },
        tasks: ['Đặt 10 chấm.', 'Chia thành 2 nhóm đều.', 'Chia thành 5 nhóm đều.'],
      },
    ],
    generatorIds: ['g2-mul-5', 'g2-div-5', 'g2-mul-2', 'g2-div-2', 'g2-mul-mixed', 'g2-div-mixed'],
    pool: ch8,
  },
  {
    objectives: [
      'Nhận biết được khối trụ, khối cầu qua vật thật.',
      'Phân biệt được vật lăn được và không lăn được.',
    ],
    skill: {
      title: 'Nhận biết khối trụ, khối cầu',
      method: 'Quan sát bề mặt và cách chuyển động của vật để gọi đúng tên khối.',
      examples: [
        {
          question: 'Quả bóng có dạng khối gì?',
          solution: 'Quả bóng có dạng khối cầu, lăn được mọi hướng.',
        },
        {
          question: 'Lon sữa có dạng khối gì?',
          solution: 'Lon sữa có dạng khối trụ, lăn được khi nằm ngang.',
        },
      ],
    },
    mistakes: [
      {
        wrong: 'Gọi hộp sữa là khối cầu.',
        why: 'Hộp sữa có các mặt phẳng, không tròn đều.',
        fix: 'Quan sát bề mặt cong hay phẳng để gọi tên.',
      },
      {
        wrong: 'Cho rằng khối trụ lăn được mọi hướng.',
        why: 'Khối trụ chỉ lăn khi đặt nằm ngang.',
        fix: 'Thử đặt khối trụ đứng và nằm ngang để so sánh.',
      },
    ],
    visuals: [
      {
        preset: 'solid',
        params: { type: 'cylinder' },
        caption: 'Khối trụ có hai mặt đáy tròn.',
        alt: 'Hình khối trụ',
      },
      {
        preset: 'solid',
        params: { type: 'sphere' },
        caption: 'Khối cầu có bề mặt cong khép kín.',
        alt: 'Hình khối cầu',
      },
    ],
    manipulatives: [
      {
        id: 'solid-3d-net',
        title: 'Quan sát khối',
        prompt: 'Kéo thanh trượt để mở và quan sát các mặt của khối.',
        initialConfig: {},
        tasks: ['Quan sát khối trụ.', 'Quan sát khối cầu.', 'Kể tên vật có dạng đó.'],
      },
    ],
    generatorIds: [],
    pool: ch9,
  },
  {
    objectives: [
      'Đọc, viết được số có ba chữ số trong phạm vi 1 000.',
      'Phân tích số thành trăm, chục, đơn vị và so sánh được các số.',
      'Biết 10 trăm bằng 1 nghìn.',
    ],
    skill: {
      title: 'Cấu tạo số có ba chữ số',
      method: 'Xác định chữ số hàng trăm, hàng chục, hàng đơn vị rồi đọc, viết và so sánh.',
      examples: [
        { question: 'Số gồm 3 trăm, 4 chục, 5 đơn vị là số nào?', solution: 'Là số 345.' },
        { question: 'Viết 450 thành tổng.', solution: '450 = 400 + 50.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đọc 305 là "ba trăm năm mươi".',
        why: 'Hàng chục bằng 0 phải đọc "linh".',
        fix: '305 đọc là "ba trăm linh năm".',
      },
      {
        wrong: 'Viết 450 = 400 + 5.',
        why: '5 đứng ở hàng chục nên là 50.',
        fix: '450 = 400 + 50.',
      },
    ],
    visuals: [
      {
        preset: 'place-value',
        params: { value: 345 },
        caption: 'Số 345 gồm 3 trăm, 4 chục, 5 đơn vị.',
        alt: 'Mô hình trăm, chục, đơn vị của số 345',
      },
      {
        preset: 'number-line',
        params: { min: 0, max: 1000, value: 450 },
        caption: 'Tia số 0 – 1 000 giúp so sánh các số.',
        alt: 'Tia số từ 0 đến 1000 có đánh dấu 450',
      },
    ],
    manipulatives: [
      {
        id: 'base-ten-blocks',
        title: 'Trăm, chục, đơn vị',
        prompt: 'Nhập số có ba chữ số để xem các tấm trăm, thanh chục, ô đơn vị.',
        initialConfig: { value: 345 },
        tasks: ['Nhập 345.', 'Đọc 3 trăm, 4 chục, 5 đơn vị.', 'Thử với 450.'],
      },
      {
        id: 'number-line',
        title: 'Tia số 0 – 1 000',
        prompt: 'Kéo chấm tròn để so sánh vị trí các số.',
        initialConfig: { min: 0, max: 1000, value: 450 },
        tasks: ['Chọn 450.', 'Chọn 900.', 'So sánh hai số.'],
      },
    ],
    generatorIds: ['g2-numbers-1000', 'g2-read-write-1000', 'g2-compare-1000'],
    pool: ch10,
  },
  {
    objectives: [
      'Đổi được các đơn vị độ dài đề-xi-mét, mét, ki-lô-mét với xăng-ti-mét.',
      'Nhận biết được các tờ tiền Việt Nam và tính tiền trong tình huống đơn giản.',
    ],
    skill: {
      title: 'Đổi đơn vị độ dài và tính tiền',
      method: 'Ghi nhớ 1 m = 10 dm = 100 cm, 1 km = 1 000 m; tính tiền bằng phép cộng, trừ.',
      examples: [
        { question: '3 m bằng bao nhiêu đề-xi-mét?', solution: '3 × 10 = 30 dm.' },
        {
          question: 'Mua 4 000 đồng, đưa 10 000 đồng. Trả lại bao nhiêu?',
          solution: '10 000 - 4 000 = 6 000 đồng.',
        },
      ],
    },
    mistakes: [
      {
        wrong: '1 m = 10 cm.',
        why: '1 m = 100 cm, còn 10 cm = 1 dm.',
        fix: 'Nhớ 1 m = 10 dm = 100 cm.',
      },
      {
        wrong: 'Tính tiền thừa bằng cách cộng.',
        why: 'Tiền thừa là hiệu số tiền đưa và giá tiền.',
        fix: 'Lấy tiền đưa trừ giá tiền.',
      },
    ],
    visuals: [
      {
        preset: 'ruler',
        params: { value: 10, max: 20, unit: 'cm' },
        caption: 'Thước chia vạch xăng-ti-mét.',
        alt: 'Thước chia vạch xăng-ti-mét',
      },
      {
        preset: 'money',
        params: { value: 5000 },
        caption: 'Tờ tiền 5 000 đồng.',
        alt: 'Tờ tiền 5 000 đồng',
      },
    ],
    manipulatives: [
      {
        id: 'measurement-scale',
        title: 'Thước đo độ dài',
        prompt: 'Kéo thanh trượt để chọn độ dài và đọc số đo.',
        initialConfig: { value: 10, min: 0, max: 20, unit: 'cm', label: 'Độ dài' },
        tasks: ['Chọn 10 cm.', 'Đổi 10 cm ra dm.', 'Chọn 1 m nếu thước dài hơn.'],
      },
      {
        id: 'measurement-scale',
        title: 'Khay tiền Việt Nam',
        prompt: 'Kéo để chọn số tiền và tính tiền thừa.',
        initialConfig: {
          value: 5000,
          min: 0,
          max: 20000,
          step: 1000,
          unit: 'đồng',
          label: 'Số tiền',
        },
        tasks: ['Chọn 5 000 đồng.', 'Chọn 10 000 đồng.', 'Tính tiền thừa khi mua 4 000 đồng.'],
      },
    ],
    generatorIds: ['g2-length-convert', 'g2-money'],
    pool: ch11,
  },
  {
    objectives: [
      'Thực hiện được cộng, trừ không nhớ và có nhớ trong phạm vi 1 000.',
      'Đặt tính đúng theo các hàng trăm, chục, đơn vị.',
      'Giải được bài toán có lời văn trong phạm vi 1 000.',
    ],
    skill: {
      title: 'Đặt tính trong phạm vi 1 000',
      method: 'Viết các số thẳng hàng trăm, chục, đơn vị rồi tính từ phải sang trái.',
      examples: [
        { question: 'Tính 325 + 143.', solution: '5 + 3 = 8; 2 + 4 = 6; 3 + 1 = 4. Kết quả 468.' },
        { question: 'Tính 700 - 250.', solution: '0 không trừ được 0? Mượn: 700 - 250 = 450.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Đặt 325 + 143 lệch cột.',
        why: 'Các chữ số cùng hàng phải thẳng cột.',
        fix: 'Viết thẳng hàng trăm, chục, đơn vị.',
      },
      {
        wrong: 'Quên mượn khi trừ 700 - 250.',
        why: 'Hàng chục 0 không trừ được 5.',
        fix: 'Mượn 1 trăm = 10 chục rồi trừ tiếp.',
      },
    ],
    visuals: [
      {
        preset: 'vertical',
        params: { a: 325, b: 143, op: '+' },
        caption: 'Đặt tính cộng ba chữ số thẳng cột.',
        alt: 'Phép tính 325 cộng 143 đặt thẳng cột',
      },
      {
        preset: 'place-value',
        params: { value: 325 },
        caption: 'Số 325 gồm 3 trăm, 2 chục, 5 đơn vị.',
        alt: 'Mô hình trăm, chục, đơn vị của số 325',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Đặt tính ba chữ số',
        prompt: 'Nhập hai số ba chữ số để kiểm tra kết quả.',
        initialConfig: { a: 325, b: 143 },
        tasks: ['Tính 325 + 143.', 'Tính 325 - 143.', 'Kiểm tra lại.'],
      },
      {
        id: 'base-ten-blocks',
        title: 'Mô hình trăm, chục, đơn vị',
        prompt: 'Nhập số để đổi và kiểm tra khi cộng, trừ.',
        initialConfig: { value: 325 },
        tasks: ['Nhập 325.', 'Thêm 143.', 'Đọc kết quả.'],
      },
    ],
    generatorIds: ['g2-add-1000', 'g2-sub-1000', 'g2-add-carry-1000', 'g2-sub-carry-1000'],
    pool: ch12,
  },
  {
    objectives: [
      'Thu thập, phân loại và kiểm đếm được số liệu đơn giản.',
      'Đọc được biểu đồ tranh.',
      'Phân biệt được sự kiện chắc chắn, có thể, không thể.',
    ],
    skill: {
      title: 'Đọc biểu đồ và dự đoán khả năng',
      method:
        'Đếm số biểu tượng, nhân với giá trị mỗi biểu tượng; quan sát các vật có trong túi để nhận xét khả năng.',
      examples: [
        { question: 'Mỗi ★ là 2 bạn. 4 ★ là bao nhiêu bạn?', solution: '4 × 2 = 8 bạn.' },
        {
          question: 'Túi chỉ có bóng xanh, lấy ra bóng đỏ là sự kiện gì?',
          solution: 'Là sự kiện không thể.',
        },
      ],
    },
    mistakes: [
      {
        wrong: 'Đếm 4 ★ là 4 bạn khi mỗi ★ là 2 bạn.',
        why: 'Phải nhân số biểu tượng với giá trị mỗi biểu tượng.',
        fix: '4 × 2 = 8 bạn.',
      },
      {
        wrong: 'Cho rằng sự kiện có thể là chắc chắn.',
        why: 'Có thể xảy ra nhưng không chắc chắn.',
        fix: 'Phân biệt chắc chắn – có thể – không thể.',
      },
    ],
    visuals: [
      {
        preset: 'picture-graph',
        params: { data: graphData },
        caption: 'Biểu đồ tranh về loại quả yêu thích.',
        alt: 'Biểu đồ tranh về loại quả yêu thích',
      },
      {
        preset: 'ten-frame',
        params: { count: 6 },
        caption: 'Mỗi chấm tượng trưng cho một lượt kiểm đếm.',
        alt: 'Khung 10 ô có 6 chấm',
      },
    ],
    manipulatives: [
      {
        id: 'motion-chart',
        title: 'Lập biểu đồ tranh',
        prompt: 'Bấm thêm, bớt để lập biểu đồ tranh và đọc số liệu.',
        initialConfig: { mode: 'chart', data: graphData },
        tasks: ['Tăng số xoài lên 7.', 'Đọc số táo.', 'So sánh xoài và táo.'],
      },
      {
        id: 'motion-chart',
        title: 'Túi bóng và khả năng xảy ra',
        prompt: 'Bấm lấy bóng để kiểm chứng sự kiện chắc chắn, có thể, không thể.',
        initialConfig: { mode: 'probability', red: 3, blue: 2 },
        tasks: ['Đếm số bóng mỗi màu.', 'Lấy thử 5 lần.', 'Nêu một sự kiện không thể.'],
      },
    ],
    generatorIds: [],
    pool: ch13,
  },
  {
    objectives: [
      'Hệ thống được toàn bộ kiến thức Toán 2: số, bốn phép tính, hình học, đo lường, thống kê.',
      'Vận dụng giải bài toán tổng hợp và tự kiểm tra kết quả.',
    ],
    skill: {
      title: 'Vận dụng tổng hợp cuối năm',
      method: 'Đọc kĩ đề, xác định dạng toán, chọn phép tính và kiểm tra lại bằng cách thử lại.',
      examples: [
        {
          question: 'Có 4 nhóm, mỗi nhóm 5 bạn. Có tất cả bao nhiêu bạn?',
          solution: '4 × 5 = 20 bạn.',
        },
        { question: '325 + 143 = ?', solution: '325 + 143 = 468.' },
      ],
    },
    mistakes: [
      {
        wrong: 'Chọn sai phép tính khi giải toán có lời văn.',
        why: 'Chưa xác định "thêm" hay "bớt", "gấp" hay "chia đều".',
        fix: 'Gạch chân từ khóa rồi chọn phép tính.',
      },
      {
        wrong: 'Không kiểm tra lại kết quả.',
        why: 'Dễ mắc lỗi nhớ, mượn.',
        fix: 'Thử lại bằng phép tính ngược.',
      },
    ],
    visuals: [
      {
        preset: 'number-line',
        params: { min: 0, max: 1000, value: 500 },
        caption: 'Ôn tập số và phép tính trong phạm vi 1 000.',
        alt: 'Tia số từ 0 đến 1000',
      },
      {
        preset: 'picture-graph',
        params: { data: graphData },
        caption: 'Ôn tập đọc biểu đồ tranh.',
        alt: 'Biểu đồ tranh về loại quả',
      },
    ],
    manipulatives: [
      {
        id: 'vertical-arithmetic',
        title: 'Ôn đặt tính cuối năm',
        prompt: 'Nhập hai số để ôn cộng, trừ trong phạm vi 1 000.',
        initialConfig: { a: 456, b: 123 },
        tasks: ['Tính 456 + 123.', 'Tính 456 - 123.', 'Kiểm tra lại.'],
      },
      {
        id: 'multiplication-array',
        title: 'Ôn nhân, chia',
        prompt: 'Thay đổi hàng, cột để ôn bảng nhân, chia.',
        initialConfig: { rows: 5, cols: 4 },
        tasks: ['Xếp 5 hàng, 4 cột.', 'Đọc 5 × 4 = 20.', 'Chia 20 thành 5 nhóm.'],
      },
    ],
    generatorIds: ['g2-add-1000', 'g2-sub-1000', 'g2-mul-5', 'g2-div-5'],
    pool: ch14,
  },
];
