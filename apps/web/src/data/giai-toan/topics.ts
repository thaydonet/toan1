export interface TopicExample {
  label: string;
  command: string;
  note?: string;
}

export interface TopicHowToStep {
  name: string;
  text: string;
}

export interface TopicFaq {
  question: string;
  answer: string;
}

export interface GiaiToanTopic {
  slug: string;
  title: string;
  shortTitle: string;
  metaTitle: string;
  description: string;
  keywords: readonly string[];
  gradeLabel: string;
  defaultExpr: string;
  placeholder: string;
  theorySummary: string;
  formulas: readonly string[];
  howToName: string;
  howToSteps: readonly TopicHowToStep[];
  examples: readonly TopicExample[];
  faqs: readonly TopicFaq[];
  practiceUrl: string;
  practiceLabel: string;
  relatedSlugs: readonly string[];
}

export const GIAI_TOAN_TOPICS: readonly GiaiToanTopic[] = [
  {
    slug: 'giai-phuong-trinh-bac-2',
    title: 'Giải phương trình bậc 2 online từng bước',
    shortTitle: 'Phương trình bậc 2',
    metaTitle: 'Giải Phương Trình Bậc 2 Online Có Lời Giải Từng Bước (Δ) | TOAN1.COM',
    description:
      'Công cụ giải phương trình bậc 2 online miễn phí: tự tính biệt thức Δ = b² − 4ac, biện luận nghiệm kép, vô nghiệm thực và hiển thị lời giải từng bước kèm đồ thị parabol.',
    keywords: [
      'giải phương trình bậc 2',
      'máy tính phương trình bậc hai',
      'tính delta online',
      'giải pt bậc 2 từng bước',
    ],
    gradeLabel: 'Lớp 9 – 10',
    defaultExpr: 'solve(x^2 - 5x + 6 = 0, x)',
    placeholder: 'VD: solve(x^2 - 5x + 6 = 0, x) hoặc x² − 5x + 6 = 0',
    theorySummary:
      'Phương trình bậc hai một ẩn có dạng chuẩn ax² + bx + c = 0 (với a ≠ 0). Để giải chính xác, ta tính biệt thức Δ = b² − 4ac rồi biện luận số nghiệm thực theo dấu của Δ.',
    formulas: [
      'Δ = b² − 4ac',
      'Δ > 0 ⇒ x₁,₂ = (−b ± √Δ) / (2a)',
      'Δ = 0 ⇒ nghiệm kép x = −b / (2a)',
      'Δ < 0 ⇒ vô nghiệm trên ℝ',
    ],
    howToName: 'Cách giải phương trình bậc hai từng bước',
    howToSteps: [
      {
        name: 'Đưa về dạng chuẩn',
        text: 'Chuyển mọi hạng tử sang vế trái để có ax² + bx + c = 0 và xác định rõ các hệ số a, b, c.',
      },
      {
        name: 'Tính biệt thức Δ',
        text: 'Thay a, b, c vào công thức Δ = b² − 4ac (chú ý dấu ngoặc khi b hoặc c âm).',
      },
      {
        name: 'Biện luận và tìm nghiệm',
        text: 'Dựa vào dấu Δ để kết luận 2 nghiệm phân biệt, 1 nghiệm kép hay vô nghiệm thực.',
      },
      {
        name: 'Kiểm tra lại',
        text: 'Thế nghiệm vừa tìm được vào phương trình ban đầu hoặc quan sát giao điểm của parabol với trục Ox.',
      },
    ],
    examples: [
      {
        label: 'Hai nghiệm phân biệt',
        command: 'solve(x^2 - 5x + 6 = 0, x)',
        note: 'Δ = 1 > 0 → x = 2, x = 3',
      },
      {
        label: 'Nghiệm kép phân số',
        command: 'solve(9x^2 - 6x + 1 = 0, x)',
        note: 'Δ = 0 → x = 1/3',
      },
      {
        label: 'Vô nghiệm thực',
        command: 'solve(x^2 + 2x + 5 = 0, x)',
        note: 'Δ = −16 < 0',
      },
    ],
    faqs: [
      {
        question: 'Có cần gõ đúng cú pháp solve(..., x) không?',
        answer:
          'Không bắt buộc. Bạn có thể gõ tự nhiên như "x² − 5x + 6 = 0" hoặc "giải pt x^2 - 4 = 0", hệ thống sẽ tự chuẩn hóa sang lệnh solve() và tính từng bước.',
      },
      {
        question: 'Khi Δ < 0 thì phương trình có nghiệm không?',
        answer:
          'Trên tập số thực ℝ, phương trình vô nghiệm. Trên tập số phức ℂ (chương trình THPT), phương trình vẫn có 2 nghiệm phức liên hợp.',
      },
      {
        question: 'Làm sao xử lý phương trình bậc 2 có ẩn khác x?',
        answer:
          'Bạn chỉ cần nhập đúng tên biến, ví dụ solve(t^2 - 3t + 2 = 0, t) hoặc gõ trực tiếp t² − 3t + 2 = 0.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-9/',
    practiceLabel: 'Luyện Toán lớp 9',
    relatedSlugs: [
      'giai-he-phuong-trinh',
      'giai-bat-phuong-trinh',
      'khai-trien-phan-tich-da-thuc',
      'khao-sat-ham-so',
    ],
  },
  {
    slug: 'giai-he-phuong-trinh',
    title: 'Giải hệ phương trình 2 ẩn, 3 ẩn online',
    shortTitle: 'Hệ phương trình',
    metaTitle: 'Giải Hệ Phương Trình 2 Ẩn, 3 Ẩn Online (Cramer & Gauss) | TOAN1.COM',
    description:
      'Giải hệ phương trình tuyến tính 2 ẩn bằng định thức Cramer (có biện luận vô nghiệm, vô số nghiệm) và hệ 3 ẩn bằng khử Gauss từng bước miễn phí.',
    keywords: [
      'giải hệ phương trình',
      'hệ phương trình 2 ẩn',
      'hệ phương trình 3 ẩn',
      'quy tắc cramer online',
    ],
    gradeLabel: 'Lớp 9 – 10',
    defaultExpr: 'hệ x+y=5, x-y=1',
    placeholder: 'VD: hệ x+y=5, x-y=1 hoặc hệ x+y+z=6, 2x-y+z=3, x+2y-z=2',
    theorySummary:
      'Hệ phương trình bậc nhất hai ẩn có dạng a₁x + b₁y = c₁ và a₂x + b₂y = c₂. Với hệ 2 ẩn, quy tắc Cramer giúp tính và biện luận nhanh qua D, Dx, Dy. Với hệ từ 3 ẩn trở lên, phương pháp khử Gauss đưa ma trận bổ sung [A | B] về dạng bậc thang để thế ngược tìm nghiệm.',
    formulas: [
      'D = a₁b₂ − a₂b₁, Dx = c₁b₂ − c₂b₁, Dy = a₁c₂ − a₂c₁',
      'D ≠ 0 ⇒ x = Dx/D, y = Dy/D',
      'D = Dx = Dy = 0 ⇒ vô số nghiệm',
      'D = 0 và (Dx, Dy) ≠ (0, 0) ⇒ vô nghiệm',
    ],
    howToName: 'Cách giải hệ phương trình tuyến tính từng bước',
    howToSteps: [
      {
        name: 'Đưa hệ về dạng chuẩn',
        text: 'Sắp xếp các ẩn cùng thứ tự ở vế trái và đưa hằng số tự do sang vế phải của mỗi phương trình.',
      },
      {
        name: 'Tính định thức hoặc lập ma trận',
        text: 'Với hệ 2 ẩn, tính D, Dx, Dy theo công thức Cramer. Với hệ 3+ ẩn, lập ma trận bổ sung [A | B].',
      },
      {
        name: 'Khử / biện luận và kết luận',
        text: 'Kiểm tra điều kiện có nghiệm duy nhất, sau đó tính từng ẩn và đối chiếu lại với các phương trình ban đầu.',
      },
    ],
    examples: [
      { label: 'Hệ 2 ẩn cơ bản', command: 'hệ x+y=5, x-y=1', note: 'x = 3, y = 2' },
      {
        label: 'Hệ 2 ẩn vô nghiệm',
        command: 'hệ x+y=1, 2x+2y=5',
        note: 'D = 0, Dx ≠ 0',
      },
      {
        label: 'Hệ 3 ẩn (khử Gauss)',
        command: 'hệ x+y+z=6, 2x-y+z=3, x+2y-z=2',
        note: 'x = 1, y = 2, z = 3',
      },
    ],
    faqs: [
      {
        question: 'Ngăn cách các phương trình trong hệ bằng dấu gì?',
        answer:
          'Bạn có thể dùng dấu phẩy (,), dấu chấm phẩy (;), hoặc gõ tự nhiên bằng từ "và", ví dụ "giải hệ phương trình x+y=5 và x-y=1".',
      },
      {
        question: 'Hệ có hỗ trợ 3 ẩn x, y, z không?',
        answer:
          'Có. Hệ 3 ẩn (hoặc nhiều hơn miễn số phương trình bằng số ẩn) sẽ được giải bằng phép khử Gauss hiển thị rõ ma trận bậc thang.',
      },
      {
        question: 'Tại sao hệ vô số nghiệm vẫn hiển thị lời giải?',
        answer:
          'Với hệ 2 ẩn, khi D = Dx = Dy = 0 hệ thống sẽ trình bày đầy đủ bước tính định thức và kết luận hai phương trình tương đương.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-9/',
    practiceLabel: 'Luyện Toán lớp 9',
    relatedSlugs: ['giai-phuong-trinh-bac-2', 'giai-bat-phuong-trinh', 'toa-do-vecto-oxy-oxyz'],
  },
  {
    slug: 'giai-bat-phuong-trinh',
    title: 'Giải bất phương trình bậc nhất, bậc 2 online',
    shortTitle: 'Bất phương trình',
    metaTitle: 'Giải Bất Phương Trình Bậc Nhất, Bậc 2 Từng Bước | TOAN1.COM',
    description:
      'Giải bất phương trình bậc nhất (nhắc đổi chiều khi chia số âm) và bất phương trình bậc 2 xét dấu tam thức "trong trái, ngoài cùng" có lời giải chi tiết.',
    keywords: [
      'giải bất phương trình',
      'bất phương trình bậc 2',
      'xét dấu tam thức bậc hai',
      'tập nghiệm bất phương trình',
    ],
    gradeLabel: 'Lớp 8 – 10',
    defaultExpr: 'solve(x^2 - 4 <= 0, x)',
    placeholder: 'VD: solve(x^2 - 4 <= 0, x) hoặc -2x + 6 >= 0',
    theorySummary:
      'Khi giải bất phương trình bậc nhất, quy tắc quan trọng nhất là đổi chiều bất đẳng thức khi nhân/chia hai vế cho số âm. Với bất phương trình bậc hai, ta xét dấu tam thức f(x) = ax² + bx + c dựa vào biệt thức Δ và quy tắc "trong trái, ngoài cùng".',
    formulas: [
      'a < 0: ax + b > 0 ⇔ x < −b/a (đổi chiều)',
      'Δ > 0 (x₁ < x₂): trong (x₁; x₂) trái dấu a, ngoài cùng dấu a',
      'Δ = 0: f(x) cùng dấu a với mọi x ≠ −b/(2a)',
      'Δ < 0: f(x) luôn cùng dấu a với mọi x ∈ ℝ',
    ],
    howToName: 'Cách giải bất phương trình bậc hai từng bước',
    howToSteps: [
      {
        name: 'Chuyển vế đưa về f(x) so sánh với 0',
        text: 'Đưa toàn bộ hạng tử sang vế trái và xác định dấu hệ số a của x².',
      },
      {
        name: 'Tìm nghiệm của f(x) = 0',
        text: 'Tính Δ = b² − 4ac để tìm các nghiệm x₁, x₂ chia trục số thành các khoảng.',
      },
      {
        name: 'Xét dấu và kết luận tập nghiệm',
        text: 'Áp dụng quy tắc xét dấu tam thức và chú ý lấy hay loại đầu mút tùy dấu ≤, ≥ hay <, >.',
      },
    ],
    examples: [
      {
        label: 'BPT bậc 2 trong khoảng',
        command: 'solve(x^2 - 4 <= 0, x)',
        note: '−2 ≤ x ≤ 2',
      },
      {
        label: 'BPT bậc 2 ngoài khoảng',
        command: 'solve(x^2 - 4 > 0, x)',
        note: 'x < −2 hoặc x > 2',
      },
      {
        label: 'BPT bậc nhất hệ số âm',
        command: 'solve(-2x + 6 >= 0, x)',
        note: 'x ≤ 3 (đổi chiều)',
      },
    ],
    faqs: [
      {
        question: 'Gõ dấu ≤ và ≥ như thế nào trên bàn phím thường?',
        answer:
          'Bạn có thể gõ "<=" và ">=" hoặc mở bàn phím toán học ngay trong ô nhập để bấm trực tiếp ký hiệu ≤ và ≥.',
      },
      {
        question: 'Hệ thống có xét đúng trường hợp Δ = 0 không?',
        answer:
          'Có. Cả 4 trường hợp biên (<, <=, >, >=) khi Δ = 0 đều được xét chính xác (ℝ, x ≠ x₀, x = x₀, hoặc ∅).',
      },
      {
        question: 'Có giải được bất phương trình bậc 3 trở lên không?',
        answer:
          'Có. Các bất phương trình bậc ≥ 3 hoặc phân thức sẽ dùng phương pháp tìm nghiệm số rồi xét dấu trên từng khoảng.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-10/',
    practiceLabel: 'Luyện Toán lớp 10',
    relatedSlugs: ['giai-phuong-trinh-bac-2', 'giai-he-phuong-trinh', 'khao-sat-ham-so'],
  },
  {
    slug: 'tinh-dao-ham',
    title: 'Tính đạo hàm online từng bước (cấp 1, cấp n)',
    shortTitle: 'Tính đạo hàm',
    metaTitle: 'Tính Đạo Hàm Online Có Lời Giải Từng Bước | TOAN1.COM',
    description:
      'Máy tính đạo hàm online miễn phí: áp dụng quy tắc tổng/hiệu, tích, thương, hàm hợp, tính đạo hàm cấp 2/cấp n và tính giá trị f′(x₀) tại một điểm.',
    keywords: ['tính đạo hàm online', 'đạo hàm từng bước', 'đạo hàm cấp 2', 'máy tính đạo hàm'],
    gradeLabel: 'Lớp 11 – 12',
    defaultExpr: "derivative('x^3 + 2x^2 - 5x + 1', 'x')",
    placeholder: "VD: derivative('x^3 + 2x^2 - 5x + 1', 'x') hoặc đạo hàm x^2 + 3x tại x=2",
    theorySummary:
      'Đạo hàm f′(x) đo tốc độ biến thiên tức thời của hàm số và bằng hệ số góc của tiếp tuyến tại điểm x. Khi tính, cần nhận diện đúng cấu trúc biểu thức (tổng, hiệu, tích, thương hay hàm hợp) để áp dụng quy tắc tương ứng.',
    formulas: [
      '(xⁿ)′ = n·xⁿ⁻¹',
      '(u · v)′ = u′v + uv′',
      '(u / v)′ = (u′v − uv′) / v²',
      '(sin x)′ = cos x, (cos x)′ = −sin x, (eˣ)′ = eˣ, (ln x)′ = 1/x',
    ],
    howToName: 'Cách tính đạo hàm hàm số từng bước',
    howToSteps: [
      {
        name: 'Xác định cấu trúc hàm số',
        text: 'Nhận diện biểu thức là tổng/hiệu, tích, thương hay hàm hợp f(u(x)).',
      },
      {
        name: 'Áp dụng quy tắc đạo hàm tương ứng',
        text: 'Tách từng hạng tử hoặc đặt u, v rồi lấy đạo hàm theo công thức cơ bản.',
      },
      {
        name: 'Rút gọn biểu thức kết quả',
        text: 'Thu gọn các hạng tử đồng dạng; nếu đề yêu cầu đạo hàm cấp n hoặc tại điểm x₀ thì tiếp tục bước kế tiếp.',
      },
    ],
    examples: [
      {
        label: 'Đa thức bậc 3',
        command: "derivative('x^3 + 2x^2 - 5x + 1', 'x')",
        note: '3x² + 4x − 5',
      },
      {
        label: 'Quy tắc tích',
        command: "derivative('x * sin(x)', 'x')",
        note: 'sin(x) + x·cos(x)',
      },
      {
        label: 'Đạo hàm tại điểm',
        command: 'đạo hàm x^2 + 3x tại x=2',
        note: "f'(2) = 7",
      },
    ],
    faqs: [
      {
        question: 'Làm sao tính đạo hàm cấp 2 hoặc cấp 3?',
        answer:
          'Bạn chỉ cần gõ tự nhiên "đạo hàm cấp 2 của x^4" hoặc "đạo hàm cấp 3 sin(x)", hệ thống sẽ trình bày từng cấp một.',
      },
      {
        question: 'Có nhập được tiếng Việt như "tính đạo hàm của hàm số y = x^3 - 3x" không?',
        answer: 'Có. Bộ phân tích tự động gỡ tiền tố "y =" và tính chính xác 3x² − 3.',
      },
      {
        question: 'Máy tính có hỗ trợ ln(x) không?',
        answer: 'Có. Ký hiệu ln(x) được tự động hiểu là logarit tự nhiên cơ số e.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-11/',
    practiceLabel: 'Luyện Toán lớp 11',
    relatedSlugs: ['tinh-nguyen-ham', 'tinh-tich-phan', 'khao-sat-ham-so', 'tinh-gioi-han'],
  },
  {
    slug: 'tinh-nguyen-ham',
    title: 'Tính nguyên hàm (tích phân bất định) online',
    shortTitle: 'Nguyên hàm',
    metaTitle: 'Tính Nguyên Hàm Online Có Từng Bước (+ C) | TOAN1.COM',
    description:
      'Công cụ tìm nguyên hàm (tích phân bất định) online miễn phí: tự tách tổng/hiệu, áp dụng công thức nguyên hàm cơ bản và trình bày rõ hằng số + C.',
    keywords: [
      'tính nguyên hàm online',
      'tìm nguyên hàm từng bước',
      'tích phân bất định',
      'bảng nguyên hàm',
    ],
    gradeLabel: 'Lớp 12',
    defaultExpr: 'nguyên hàm x^2 + 2x',
    placeholder: 'VD: nguyên hàm x^2 + 2x hoặc integrate(x*sin(x), x)',
    theorySummary:
      'Hàm F(x) là một nguyên hàm của f(x) nếu F′(x) = f(x). Tập hợp tất cả các nguyên hàm có dạng ∫f(x)dx = F(x) + C, trong đó C là hằng số thực bất kỳ.',
    formulas: [
      '∫ xⁿ dx = xⁿ⁺¹/(n + 1) + C (n ≠ −1)',
      '∫ (1/x) dx = ln|x| + C',
      '∫ eˣ dx = eˣ + C',
      '∫ (u ± v) dx = ∫ u dx ± ∫ v dx',
    ],
    howToName: 'Cách tìm nguyên hàm từng bước',
    howToSteps: [
      {
        name: 'Thiết lập nguyên hàm',
        text: 'Viết đúng biểu thức dưới dấu tích phân ∫ f(x) dx và biến lấy tích phân.',
      },
      {
        name: 'Tách tuyến tính / áp dụng công thức',
        text: 'Tách tổng/hiệu thành các nguyên hàm cơ bản dễ tính hơn.',
      },
      {
        name: 'Cộng hằng số C',
        text: 'Luôn bổ sung hằng số tích phân + C vào kết quả cuối cùng.',
      },
    ],
    examples: [
      { label: 'Đa thức cơ bản', command: 'nguyên hàm x^2 + 2x', note: 'x³/3 + x² + C' },
      {
        label: 'Tích phân từng phần',
        command: 'integrate(x*sin(x), x)',
        note: 'sin(x) − x·cos(x) + C',
      },
      { label: 'Phân thức 1/x', command: 'nguyên hàm 1/x', note: 'ln(x) + C' },
    ],
    faqs: [
      {
        question: 'Tại sao kết quả nguyên hàm luôn có + C?',
        answer:
          'Vì đạo hàm của một hằng số bất kỳ luôn bằng 0, nên nếu F(x) là nguyên hàm thì F(x) + C cũng là nguyên hàm của f(x).',
      },
      {
        question: 'Có dùng được cả lệnh tiếng Việt và tiếng Anh không?',
        answer: 'Có. Cả "nguyên hàm x^2" lẫn "integrate(x^2, x)" đều cho kết quả giống nhau.',
      },
      {
        question: 'Muốn tính tích phân có cận thì gõ thế nào?',
        answer:
          'Bạn thêm hai cận a, b vào cuối lệnh: integrate(x^2, x, 0, 3) hoặc gõ "tích phân của x^2 từ 0 đến 3".',
      },
    ],
    practiceUrl: '/hoc-toan/lop-12/',
    practiceLabel: 'Luyện Toán lớp 12',
    relatedSlugs: ['tinh-tich-phan', 'tinh-dao-ham', 'khao-sat-ham-so'],
  },
  {
    slug: 'tinh-tich-phan',
    title: 'Tính tích phân xác định online (Newton–Leibniz)',
    shortTitle: 'Tích phân xác định',
    metaTitle: 'Tính Tích Phân Xác Định Online (Newton–Leibniz & Simpson) | TOAN1.COM',
    description:
      'Tính tích phân xác định online từ a đến b: ưu tiên tìm nguyên hàm sơ cấp và áp dụng công thức Newton–Leibniz, tự chuyển sang quy tắc Simpson khi không có nguyên hàm sơ cấp.',
    keywords: [
      'tính tích phân online',
      'tích phân xác định từng bước',
      'công thức newton leibniz',
      'máy tính tích phân',
    ],
    gradeLabel: 'Lớp 12',
    defaultExpr: 'integrate(x^2, x, 0, 3)',
    placeholder: 'VD: integrate(x^2, x, 0, 3) hoặc tích phân của x^2 từ 0 đến 3',
    theorySummary:
      'Tích phân xác định ∫ₐᵇ f(x)dx biểu diễn diện tích đại số giới hạn bởi đồ thị y = f(x), trục Ox và hai đường thẳng x = a, x = b. Khi có nguyên hàm sơ cấp F(x), ta áp dụng công thức Newton–Leibniz F(b) − F(a).',
    formulas: [
      '∫ₐᵇ f(x) dx = [F(x)]ₐᵇ = F(b) − F(a)',
      '∫ₐᵇ k·f(x) dx = k·∫ₐᵇ f(x) dx',
      '∫ₐᵇ f(x) dx = −∫ᵦᵃ f(x) dx',
    ],
    howToName: 'Cách tính tích phân xác định từng bước',
    howToSteps: [
      {
        name: 'Xác định hàm và hai cận',
        text: 'Viết tích phân ∫ₐᵇ f(x)dx với cận dưới a và cận trên b rõ ràng.',
      },
      {
        name: 'Tìm một nguyên hàm F(x)',
        text: 'Tìm nguyên hàm sơ cấp F(x) của f(x) (nếu không có, dùng phương pháp xấp xỉ Simpson).',
      },
      {
        name: 'Áp dụng Newton–Leibniz',
        text: 'Thay cận trên b và cận dưới a rồi tính hiệu F(b) − F(a).',
      },
    ],
    examples: [
      { label: 'Đa thức từ 0 đến 3', command: 'integrate(x^2, x, 0, 3)', note: '= 9' },
      { label: 'Tích phân có hằng e', command: 'integrate(1/x, x, 1, e)', note: '= 1' },
      {
        label: 'Xấp xỉ Simpson',
        command: 'integrate(exp(-x^2), x, 0, 1)',
        note: 'Không có nguyên hàm sơ cấp',
      },
    ],
    faqs: [
      {
        question: 'Tại sao bài integrate(exp(-x^2), x, 0, 1) lại dùng quy tắc Simpson?',
        answer:
          'Vì e^(−x²) không có nguyên hàm sơ cấp. Máy tính tự nhận diện và dùng quy tắc Simpson (n = 10000) để cho giá trị xấp xỉ chính xác thay vì hiển thị hàm đặc biệt erf.',
      },
      {
        question: 'Có nhập được cận pi hoặc e không?',
        answer: 'Có. Bạn có thể nhập cận là pi, e, phân số như 1/2 hoặc số thập phân bất kỳ.',
      },
      {
        question: 'Cách nhập bằng tiếng Việt ngắn nhất?',
        answer: 'Gõ "tính tích phân của x^2 từ 0 đến 3" hoặc "tích phân từ 1 đến e của 1/x dx".',
      },
    ],
    practiceUrl: '/hoc-toan/lop-12/',
    practiceLabel: 'Luyện Toán lớp 12',
    relatedSlugs: ['tinh-nguyen-ham', 'tinh-dao-ham', 'tinh-gioi-han'],
  },
  {
    slug: 'tinh-gioi-han',
    title: 'Tính giới hạn hàm số online (lim, 0/0, ∞/∞)',
    shortTitle: 'Giới hạn hàm số',
    metaTitle: 'Tính Giới Hạn Hàm Số Online (lim, 0/0, L’Hôpital) | TOAN1.COM',
    description:
      'Máy tính giới hạn hàm số lim online: thay trực tiếp khi liên tục, nhận diện dạng vô định 0/0 kèm bước L’Hôpital, và dạng ∞/∞ khi x → ±∞.',
    keywords: ['tính giới hạn online', 'máy tính lim', 'dạng vô định 0/0', 'quy tắc lhopital'],
    gradeLabel: 'Lớp 11',
    defaultExpr: 'lim (x^2-1)/(x-1) khi x->1',
    placeholder: 'VD: lim sin(x)/x khi x->0 hoặc lim (2x^2+1)/(x^2-3) khi x->Infinity',
    theorySummary:
      'Khi tính lim f(x) khi x → x₀, ta thử thay trực tiếp trước. Nếu xuất hiện dạng vô định 0/0 hoặc ∞/∞, ta dùng phép biến đổi đại số (khử nhân tử chung, chia bậc cao nhất) hoặc quy tắc L’Hôpital.',
    formulas: [
      'lim (sin x / x) = 1 khi x → 0',
      'Dạng 0/0: lim [u(x)/v(x)] = lim [u′(x)/v′(x)] (L’Hôpital)',
      'Dạng ∞/∞ với phân thức cùng bậc: tỉ số hai hệ số bậc cao nhất',
    ],
    howToName: 'Cách tính giới hạn hàm số từng bước',
    howToSteps: [
      {
        name: 'Thử thay trực tiếp giá trị x₀',
        text: 'Nếu hàm số xác định và liên tục tại x₀, giá trị giới hạn chính là f(x₀).',
      },
      {
        name: 'Nhận diện dạng vô định',
        text: 'Phân loại dạng 0/0 (tử và mẫu cùng bằng 0) hoặc ∞/∞ (khi x tiến ra vô cực).',
      },
      {
        name: 'Khử dạng vô định và kết luận',
        text: 'Dùng L’Hôpital hoặc rút gọn nhân tử chung để tính ra giới hạn hữu hạn hoặc ±∞.',
      },
    ],
    examples: [
      { label: 'Dạng 0/0 đại số', command: 'lim (x^2-1)/(x-1) khi x->1', note: '= 2' },
      { label: 'Dạng 0/0 lượng giác', command: 'lim sin(x)/x khi x->0', note: '= 1' },
      {
        label: 'Dạng ∞/∞ phân thức',
        command: 'lim (2x^2+1)/(x^2-3) khi x->Infinity',
        note: '= 2',
      },
    ],
    faqs: [
      {
        question: 'Gõ "dương vô cực" hoặc "∞" được không?',
        answer: 'Có. Hệ thống hiểu cả Infinity, inf, ∞, "dương vô cực", và "âm vô cùng".',
      },
      {
        question: 'Khi nào áp dụng được quy tắc L’Hôpital?',
        answer:
          'Khi giới hạn có dạng vô định 0/0 hoặc ∞/∞ và tử số, mẫu số có đạo hàm trong lân cận điểm đang xét.',
      },
      {
        question: 'Có xuất được lời giải các bước ra PDF/PNG không?',
        answer: 'Có. Ngay dưới mỗi kết quả có nút Xuất ảnh (PNG), Xuất PDF và Chép LaTeX.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-11/',
    practiceLabel: 'Luyện Toán lớp 11',
    relatedSlugs: ['tinh-dao-ham', 'tim-cuc-tri-tiem-can', 'khao-sat-ham-so'],
  },
  {
    slug: 'khao-sat-ham-so',
    title: 'Khảo sát hàm số & vẽ đồ thị, bảng biến thiên',
    shortTitle: 'Khảo sát hàm số',
    metaTitle: 'Khảo Sát Hàm Số Online: Bảng Biến Thiên & Đồ Thị Tương Tác | TOAN1.COM',
    description:
      'Khảo sát hàm số lớp 12 online: tự tính đạo hàm y′, tiệm cận, cực trị, giao trục Ox/Oy, lập bảng biến thiên chuẩn SGK và vẽ đồ thị tương tác pan/zoom.',
    keywords: [
      'khảo sát hàm số online',
      'lập bảng biến thiên online',
      'vẽ đồ thị hàm số',
      'khảo sát hàm số lớp 12',
    ],
    gradeLabel: 'Lớp 12',
    defaultExpr: 'khảo sát x^3 - 3x',
    placeholder: 'VD: khảo sát x^3 - 3x hoặc khảo sát (2x+1)/(x-1)',
    theorySummary:
      'Khảo sát hàm số giúp nắm trọn hình dáng đồ thị thông qua các bước chuẩn: tìm tập xác định, tiệm cận, tính đạo hàm y′, xét dấu y′ để lập bảng biến thiên, tìm cực trị và giao điểm với các trục tọa độ.',
    formulas: [
      'Đồng biến trên K ⇔ y′ ≥ 0 trên K (bằng 0 tại hữu hạn điểm)',
      'Cực đại: y′ đổi dấu từ + sang −',
      'Cực tiểu: y′ đổi dấu từ − sang +',
    ],
    howToName: 'Quy trình khảo sát và vẽ đồ thị hàm số',
    howToSteps: [
      {
        name: 'Tính đạo hàm và tìm điểm đặc biệt',
        text: 'Tính y′, giải y′ = 0 tìm điểm tới hạn và tìm nghiệm mẫu số để xác định điểm gián đoạn / tiệm cận đứng.',
      },
      {
        name: 'Lập bảng biến thiên',
        text: 'Sắp xếp các mốc theo thứ tự tăng dần, xét dấu y′ và điền chiều mũi tên ↗ / ↘ của y.',
      },
      {
        name: 'Vẽ đồ thị hàm số',
        text: 'Vẽ đường tiệm cận, chấm cực trị, giao trục Ox/Oy rồi nối trơn theo bảng biến thiên.',
      },
    ],
    examples: [
      { label: 'Hàm bậc 3', command: 'khảo sát x^3 - 3x', note: 'CĐ(-1;2), CT(1;-2)' },
      {
        label: 'Hàm phân thức nhất biến',
        command: 'khảo sát (2x+1)/(x-1)',
        note: 'TCĐ x=1, TCN y=2',
      },
      { label: 'Hàm bậc 4 trùng phương', command: 'khảo sát x^4 - 2x^2', note: '3 cực trị' },
    ],
    faqs: [
      {
        question: 'Đồ thị có phóng to, thu nhỏ và kéo xem được không?',
        answer:
          'Có. Bạn có thể kéo chuột/ngón tay để di chuyển vùng nhìn, bấm + / − để phóng to/thu nhỏ và di chuột lên đường cong để xem tọa độ (x; y).',
      },
      {
        question: 'Ảnh PNG/PDF xuất ra có giữ cả bảng biến thiên và đồ thị không?',
        answer: 'Có. Khi xuất ảnh hoặc PDF, hệ thống giữ nguyên bảng biến thiên và đồ thị sắc nét.',
      },
      {
        question: 'Chỉ muốn vẽ đồ thị nhanh không cần bảng biến thiên?',
        answer: 'Bạn dùng lệnh "đồ thị sin(x)" hoặc "đồ thị x^2 - 4".',
      },
    ],
    practiceUrl: '/hoc-toan/lop-12/',
    practiceLabel: 'Luyện Toán lớp 12',
    relatedSlugs: ['tim-cuc-tri-tiem-can', 'tinh-dao-ham', 'tinh-gioi-han'],
  },
  {
    slug: 'tim-cuc-tri-tiem-can',
    title: 'Tìm cực trị, đơn điệu & tiệm cận hàm số',
    shortTitle: 'Cực trị & Tiệm cận',
    metaTitle: 'Tìm Cực Trị, Tiệm Cận Đứng/Ngang/Xiên Online | TOAN1.COM',
    description:
      'Tìm nhanh tiệm cận đứng, tiệm cận ngang, tiệm cận xiên, khoảng đồng biến/nghịch biến, cực đại/cực tiểu và GTLN/GTNN trên đoạn kèm đồ thị.',
    keywords: [
      'tìm tiệm cận online',
      'tìm cực trị hàm số',
      'tính đơn điệu hàm số',
      'gtln gtnn trên đoạn',
    ],
    gradeLabel: 'Lớp 12',
    defaultExpr: 'tiệm cận (2x+1)/(x-1)',
    placeholder: 'VD: tiệm cận (2x+1)/(x-1) hoặc cực trị x^3 - 3x',
    theorySummary:
      'Tiệm cận mô tả hành vi của đồ thị khi biến số hoặc giá trị hàm tiến ra vô cực. Trong khi đó, khoảng đơn điệu và cực trị được xác định trực tiếp từ dấu của đạo hàm cấp một y′.',
    formulas: [
      'TCĐ x = x₀ khi lim y = ±∞ lúc x → x₀±',
      'TCN y = y₀ khi lim y = y₀ lúc x → ±∞',
      'Cực đại tại x₀ khi y′ đổi dấu + → −; cực tiểu khi − → +',
    ],
    howToName: 'Cách tìm tiệm cận và cực trị hàm số',
    howToSteps: [
      {
        name: 'Tìm tiệm cận đứng, ngang, xiên',
        text: 'Giải phương trình mẫu = 0 (loại nghiệm triệt tiêu tử) cho TCĐ và so sánh bậc tử/mẫu cho TCN hoặc TCX.',
      },
      {
        name: 'Xét dấu đạo hàm y′',
        text: 'Tìm nghiệm của y′ = 0 và lập bảng xét dấu để xác định khoảng đồng biến, nghịch biến.',
      },
      {
        name: 'Kết luận cực trị & kiểm tra trên đồ thị',
        text: 'Đối chiếu kết quả trực tiếp trên đồ thị và bảng biến thiên kèm theo.',
      },
    ],
    examples: [
      { label: 'Tiệm cận phân thức', command: 'tiệm cận (2x+1)/(x-1)', note: 'x = 1, y = 2' },
      { label: 'Cực trị hàm bậc 3', command: 'cực trị x^3 - 3x', note: 'CĐ(-1;2), CT(1;-2)' },
      { label: 'Khoảng đơn điệu', command: 'đơn điệu x^3 - 3x', note: 'ĐB & NB' },
    ],
    faqs: [
      {
        question: 'Có tìm được tiệm cận xiên không?',
        answer:
          'Có. Khi bậc tử bằng bậc mẫu cộng 1, hệ thống chia đa thức để tìm đường tiệm cận xiên y = ax + b và vẽ nét đứt lên đồ thị.',
      },
      {
        question: 'Có tìm được giá trị lớn nhất / nhỏ nhất trên đoạn [a; b]?',
        answer: 'Có. Bạn gõ lệnh "gtln x^3 - 3x trên [-2; 2]" hoặc "min(x^2 - 4x + 3, [0; 3])".',
      },
      {
        question: 'Điểm làm mẫu bằng 0 nhưng tử cũng bằng 0 có phải tiệm cận đứng?',
        answer:
          'Không. Đó thường là điểm gián đoạn bỏ được (lỗ hổng), hệ thống đã kiểm tra triệt tiêu tử số để tránh báo nhầm.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-12/',
    practiceLabel: 'Luyện Toán lớp 12',
    relatedSlugs: ['khao-sat-ham-so', 'tinh-dao-ham', 'tinh-gioi-han'],
  },
  {
    slug: 'khai-trien-phan-tich-da-thuc',
    title: 'Khai triển, rút gọn & phân tích đa thức thành nhân tử',
    shortTitle: 'Đa thức & Nhân tử',
    metaTitle: 'Khai Triển, Rút Gọn & Phân Tích Đa Thức Thành Nhân Tử | TOAN1.COM',
    description:
      'Công cụ đại số THCS online: khai triển hằng đẳng thức, phân tích đa thức thành nhân tử và rút gọn biểu thức hữu tỉ chính xác bằng công cụ đại số ký hiệu.',
    keywords: [
      'phân tích đa thức thành nhân tử',
      'khai triển đa thức online',
      'rút gọn biểu thức online',
      'hằng đẳng thức đáng nhớ',
    ],
    gradeLabel: 'Lớp 8 – 9',
    defaultExpr: 'phân tích x^2 - 5x + 6',
    placeholder: 'VD: phân tích x^2 - 5x + 6 hoặc khai triển (x+1)^3',
    theorySummary:
      'Khai triển, rút gọn và phân tích đa thức thành nhân tử là kỹ năng nền tảng giúp giải phương trình, rút gọn phân thức và tính giới hạn nhanh hơn.',
    formulas: [
      '(a ± b)² = a² ± 2ab + b²',
      'a² − b² = (a − b)(a + b)',
      '(a + b)³ = a³ + 3a²b + 3ab² + b³',
    ],
    howToName: 'Cách biến đổi đa thức hiệu quả',
    howToSteps: [
      {
        name: 'Chọn đúng phép biến đổi',
        text: 'Dùng "khai triển" để bỏ ngoặc, "phân tích" để đưa về tích, và "rút gọn" để thu gọn biểu thức.',
      },
      {
        name: 'Nhận diện hằng đẳng thức / nhân tử chung',
        text: 'Áp dụng các hằng đẳng thức đáng nhớ hoặc nhóm hạng tử hợp lý.',
      },
      {
        name: 'Kiểm tra kết quả',
        text: 'Thử thay một giá trị cụ thể của x vào cả biểu thức gốc và kết quả để kiểm chứng.',
      },
    ],
    examples: [
      { label: 'Phân tích nhân tử', command: 'phân tích x^2 - 5x + 6', note: '(x − 2)(x − 3)' },
      { label: 'Khai triển lập phương', command: 'khai triển (x+1)^3', note: 'x³ + 3x² + 3x + 1' },
      { label: 'Rút gọn phân thức', command: 'rút gọn (x^2-4)/(x-2)', note: 'x + 2' },
    ],
    faqs: [
      {
        question: 'Có phân tích được đa thức bậc 3 trở lên không?',
        answer:
          'Có. Hệ thống dùng thư viện đại số ký hiệu Nerdamer để phân tích cả đa thức bậc cao có nghiệm hữu tỉ.',
      },
      {
        question: 'Có rút gọn được phân thức chứa biến ở mẫu?',
        answer: 'Có, ví dụ gõ "rút gọn (x^2-4)/(x-2)" sẽ trả về x + 2.',
      },
      {
        question: 'Làm sao tính giá trị của biểu thức tại một số cụ thể?',
        answer: 'Gõ "tính x^2 + 3x tại x=2" để nhận ngay kết quả 10.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-9/',
    practiceLabel: 'Luyện Toán lớp 8–9',
    relatedSlugs: ['giai-phuong-trinh-bac-2', 'giai-bat-phuong-trinh', 'giai-he-phuong-trinh'],
  },
  {
    slug: 'toa-do-vecto-oxy-oxyz',
    title: 'Tính vectơ, tọa độ Oxy & Oxyz (có hình 3D xoay)',
    shortTitle: 'Vectơ Oxy / Oxyz',
    metaTitle: 'Tính Vectơ, Tích Vô Hướng/Có Hướng Oxy & Oxyz 3D | TOAN1.COM',
    description:
      'Tính tọa độ vectơ AB, trung điểm, trọng tâm, độ dài, khoảng cách, góc giữa 2 vectơ, tích vô hướng và tích có hướng trong Oxy/Oxyz kèm hình vẽ 2D/3D xoay tương tác.',
    keywords: [
      'tính vecto online',
      'tọa độ oxyz',
      'tích có hướng online',
      'trọng tâm tam giác oxyz',
    ],
    gradeLabel: 'Lớp 10 & 12',
    defaultExpr: 'vecto A(1,2,3), B(4,5,6)',
    placeholder: 'VD: vecto A(1,2,3), B(4,5,6) hoặc cross(u(1,0,0), v(0,1,0))',
    theorySummary:
      'Trong hệ tọa độ Oxy (2D) và Oxyz (3D), mọi phép toán hình học đều được quy về tính toán đại số trên bộ tọa độ (x; y) hoặc (x; y; z). Máy tính tự động dựng hình minh họa 2D hoặc 3D cho phép kéo xoay góc nhìn.',
    formulas: [
      'AB⃗ = (x_B − x_A; y_B − y_A; z_B − z_A)',
      'Trung điểm M = ((x_A + x_B)/2; (y_A + y_B)/2; (z_A + z_B)/2)',
      'Trọng tâm G = (A + B + C) / 3',
      'u⃗ · v⃗ = x₁x₂ + y₁y₂ + z₁z₂',
    ],
    howToName: 'Cách tính toán vectơ & tọa độ Oxyz',
    howToSteps: [
      {
        name: 'Nhập tọa độ điểm hoặc vectơ',
        text: 'Dùng dạng A(1,2) cho Oxy hoặc A(1,2,3) cho Oxyz (hỗ trợ cả dấu phẩy và chấm phẩy).',
      },
      {
        name: 'Chọn phép toán hình học',
        text: 'Dùng vecto, trung điểm, trọng tâm, dot(), cross(), norm(), distance() hoặc góc giữa.',
      },
      {
        name: 'Quan sát hình minh họa 2D/3D',
        text: 'Kéo chuột trên hình 3D Oxyz để xoay góc nhìn và kiểm tra trực quan vị trí điểm/vectơ.',
      },
    ],
    examples: [
      { label: 'Vectơ 3D AB', command: 'vecto A(1,2,3), B(4,5,6)', note: '(3; 3; 3)' },
      {
        label: 'Tích có hướng Oxyz',
        command: 'cross(u(1,0,0), v(0,1,0))',
        note: '(0; 0; 1)',
      },
      {
        label: 'Trọng tâm tam giác 2D',
        command: 'trọng tâm A(0,0), B(6,0), C(0,3)',
        note: 'G(2; 1)',
      },
    ],
    faqs: [
      {
        question: 'Hình 3D Oxyz có xoay được trên điện thoại không?',
        answer:
          'Có. Bạn dùng ngón tay kéo trực tiếp trên hình 3D và bấm "↺ Góc chuẩn Oxyz" để quay về góc nhìn mặc định.',
      },
      {
        question: 'Có nhập tọa độ bằng dấu chấm phẩy A(1;2;3) như SGK Việt Nam không?',
        answer: 'Có. Hệ thống chấp nhận cả A(1;2;3) và A(1,2,3).',
      },
      {
        question: 'Tích có hướng có dùng cho 2D được không?',
        answer: 'Không. Tích có hướng cross(u, v) chỉ định nghĩa trong không gian 3 chiều Oxyz.',
      },
    ],
    practiceUrl: '/hoc-toan/lop-12/',
    practiceLabel: 'Luyện Hình học lớp 12',
    relatedSlugs: ['giai-he-phuong-trinh', 'khao-sat-ham-so', 'thong-ke-xac-suat'],
  },
  {
    slug: 'thong-ke-xac-suat',
    title: 'Thống kê, tổ hợp & xác suất (Bayes) online',
    shortTitle: 'Thống kê & Xác suất',
    metaTitle: 'Máy Tính Tổ Hợp, Xác Suất Bayes & Thống Kê Ghép Nhóm | TOAN1.COM',
    description:
      'Tính hoán vị, chỉnh hợp, tổ hợp, xác suất có điều kiện, công thức Bayes, xác suất toàn phần và các số đặc trưng thống kê (trung bình, trung vị, phương sai, độ lệch chuẩn).',
    keywords: [
      'tính tổ hợp chỉnh hợp online',
      'công thức bayes online',
      'thống kê ghép nhóm online',
      'tính phương sai độ lệch chuẩn',
    ],
    gradeLabel: 'Lớp 10 – 12',
    defaultExpr: 'tổ hợp 10 chập 3',
    placeholder: 'VD: tổ hợp 10 chập 3 hoặc bayes(0.6; 0.5; 0.2)',
    theorySummary:
      'Hệ thống hỗ trợ trọn bộ công thức tổ hợp – xác suất (Pₙ, Aₙᵏ, Cₙᵏ), xác suất có điều kiện và công thức Bayes lớp 12, cũng như các số đặc trưng đo xu thế trung tâm và độ phân tán của mẫu số liệu.',
    formulas: [
      'Pₙ = n!, Aₙᵏ = n!/(n−k)!, Cₙᵏ = n!/[k!(n−k)!]',
      'P(A|B) = P(A ∩ B) / P(B)',
      'P(B) = P(A)·P(B|A) + P(A′)·P(B|A′)',
      'P(A|B) = [P(A)·P(B|A)] / P(B) (Bayes)',
    ],
    howToName: 'Cách tính tổ hợp và xác suất Bayes',
    howToSteps: [
      {
        name: 'Phân loại bài toán đếm / xác suất',
        text: 'Xác định có phân biệt thứ tự (chỉnh hợp, hoán vị) hay không (tổ hợp), hay bài toán Bayes.',
      },
      {
        name: 'Nhập đúng lệnh tiếng Việt',
        text: 'Dùng "tổ hợp n chập k", "chỉnh hợp n chập k", "hoán vị n", "điều kiện(pAB; pB)", hoặc "bayes(pA; pBA; pBAc)".',
      },
      {
        name: 'Đọc kết quả và kiểm chứng điều kiện',
        text: 'Với xác suất, đảm bảo kết quả luôn nằm trong đoạn [0; 1].',
      },
    ],
    examples: [
      { label: 'Tổ hợp C(10, 3)', command: 'tổ hợp 10 chập 3', note: '= 120' },
      { label: 'Công thức Bayes', command: 'bayes(0.6; 0.5; 0.2)', note: 'P(A|B)' },
      {
        label: 'Thống kê có tần số',
        command: 'thống kê 2 3 4 tần số 2 4 6',
        note: 'Báo cáo đầy đủ',
      },
    ],
    faqs: [
      {
        question: 'Thứ tự 3 tham số trong lệnh bayes(a; b; c) là gì?',
        answer:
          'Lần lượt là P(A), P(B|A), và P(B|A′). Hệ thống tự tính P(B) toàn phần rồi suy ra P(A|B).',
      },
      {
        question: 'Có hỗ trợ mẫu số liệu ghép nhóm (lớp 11–12) không?',
        answer:
          'Có. Bạn gõ "thống kê ghép nhóm (2;4) (4;6) (6;8) tần số 3 5 2" để xem trung bình, trung vị, tứ phân vị, phương sai và độ lệch chuẩn.',
      },
      {
        question: 'Có thể tính giai thừa và C(n, k) bằng ký hiệu tiếng Anh?',
        answer: 'Có, ví dụ gõ "10!" hoặc "C(10; 3)".',
      },
    ],
    practiceUrl: '/hoc-toan/lop-12/',
    practiceLabel: 'Luyện Xác suất & Thống kê',
    relatedSlugs: ['toa-do-vecto-oxy-oxyz', 'tinh-tich-phan', 'giai-he-phuong-trinh'],
  },
];

export function getGiaiToanTopicBySlug(slug: string): GiaiToanTopic | undefined {
  return GIAI_TOAN_TOPICS.find((t) => t.slug === slug);
}
