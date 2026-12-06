export type ToolWorkbenchTab = 'ex_tex' | 'tikz' | 'json' | 'shortcode' | 'html';

export type Lop12Category = 'all' | 'student' | 'exam' | 'latex';

export interface Lop12Tool {
  id: string;
  name: string;
  shortTitle: string;
  description: string;
  url: string;
  icon: string;
  category: Exclude<Lop12Category, 'all'>;
  categoryLabel: string;
  badge: string;
  tags: readonly string[];
  localTab?: ToolWorkbenchTab;
}

export const LOP12_TOOL_CATEGORIES: ReadonlyArray<{ id: Lop12Category; label: string }> = [
  { id: 'all', label: 'Tất cả (10)' },
  { id: 'student', label: 'Học sinh & Tính toán' },
  { id: 'exam', label: 'Đề thi & Word / PDF' },
  { id: 'latex', label: 'LaTeX, TikZ & Mã nguồn' },
];

export const LOP12_TOOLS: readonly Lop12Tool[] = [
  {
    id: 'may-tinh-casio-580',
    name: 'Máy tính Casio fx-580VN X Online',
    shortTitle: 'Casio fx-580VN X',
    description:
      'Giả lập máy tính khoa học Casio 580 online cho học sinh THPT: giải phương trình, lượng giác, logarit, lũy thừa, căn bậc, giai thừa, chỉnh hợp và tổ hợp.',
    url: 'https://tool.lop12.com/may-tinh-casio-580',
    icon: '🧮',
    category: 'student',
    categoryLabel: 'Học sinh & Tính toán',
    badge: 'Hot · Casio 580',
    tags: ['casio 580', 'giả lập', 'tính toán'],
  },
  {
    id: 'cham-thi',
    name: 'Chấm trắc nghiệm 2025 chuẩn Bộ GD&ĐT',
    shortTitle: 'Chấm trắc nghiệm 2025',
    description:
      'Chấm phiếu trả lời trắc nghiệm chuẩn Bộ GD&ĐT 2025 bằng camera điện thoại. Tự nhận diện SBD, mã đề, 3 phần thi, nạp đáp án TNmaker và xuất file Excel.',
    url: 'https://tool.lop12.com/cham-thi',
    icon: '📷',
    category: 'exam',
    categoryLabel: 'Đề thi & Word / PDF',
    badge: 'Camera OMR',
    tags: ['chấm thi', 'omr', 'excel'],
  },
  {
    id: 'word-shuffle',
    name: 'Trộn đề thi Word Online chuẩn 2025',
    shortTitle: 'Trộn đề Word 2025',
    description:
      'Trộn đề thi Toán Word (.docx) 3 phần theo cấu trúc 2025: tự nhận diện đáp án gạch chân, lời giải chi tiết, tạo nhiều mã đề ZIP Word và Excel TNmaker.',
    url: 'https://tool.lop12.com/word-shuffle',
    icon: '🔀',
    category: 'exam',
    categoryLabel: 'Đề thi & Word / PDF',
    badge: 'Word · TNmaker',
    tags: ['trộn đề', 'docx', '3 phần'],
  },
  {
    id: 'tex-to-pdf',
    name: 'Biên dịch TeX sang PDF chuẩn A4',
    shortTitle: 'TeX → PDF A4',
    description:
      'Biên dịch đề thi Toán LaTeX (.tex) sang PDF chuẩn A4 theo cấu trúc đề thi TN THPT 2026, hỗ trợ bản in làm bài hoặc kèm lời giải và đồ họa TikZ sắc nét.',
    url: 'https://tool.lop12.com/tex-to-pdf',
    icon: '📄',
    category: 'latex',
    categoryLabel: 'LaTeX, TikZ & Mã nguồn',
    badge: 'LaTeX · PDF A4',
    tags: ['tex', 'pdf', 'in đề'],
  },
  {
    id: 'tikz-editor',
    name: 'TikZ Editor — Vẽ hình Toán học LaTeX trực tuyến',
    shortTitle: 'TikZ Editor',
    description:
      'Trình biên dịch mã LaTeX TikZ trực tuyến: dán mã TikZ, xem trước hình vẽ Toán học sắc nét và tải về định dạng PNG, PDF hoặc TEX miễn phí.',
    url: 'https://tool.lop12.com/tikz-editor',
    icon: '📐',
    category: 'latex',
    categoryLabel: 'LaTeX, TikZ & Mã nguồn',
    badge: 'TikZ · PNG/PDF',
    tags: ['tikz', 'svg', 'hình vẽ'],
    localTab: 'tikz',
  },
  {
    id: 'json-to-word',
    name: 'Chuyển đổi JSON sang Word đề thi Toán',
    shortTitle: 'JSON → Word (.docx)',
    description:
      'Xuất JSON Quiz Bank thành đề thi Toán Word (.docx) hoàn chỉnh. Hỗ trợ công thức Equation, MathType và nhúng sẵn hình ảnh đề thi.',
    url: 'https://tool.lop12.com/json-to-word',
    icon: '📝',
    category: 'exam',
    categoryLabel: 'Đề thi & Word / PDF',
    badge: 'Equation · MathType',
    tags: ['json', 'word', 'mathtype'],
  },
  {
    id: 'latex-to-json',
    name: 'Chuyển đổi LaTeX (.tex) sang JSON Quiz Bank',
    shortTitle: 'LaTeX (.tex) → JSON',
    description:
      'Chuyển đổi file đề thi Toán LaTeX (.tex) sang định dạng JSON Quiz Bank. Tự động biên dịch hình vẽ TikZ sang SVG và gắn link hình ảnh.',
    url: 'https://tool.lop12.com/latex-to-json',
    icon: '🔄',
    category: 'latex',
    categoryLabel: 'LaTeX, TikZ & Mã nguồn',
    badge: 'TeX → JSON',
    tags: ['ex_test', 'latex', 'json'],
    localTab: 'ex_tex',
  },
  {
    id: 'edit-html',
    name: 'Trình soạn thảo HTML trực quan hỗ trợ LaTeX',
    shortTitle: 'Sửa HTML đề Toán',
    description:
      'Mở, dán và chỉnh sửa HTML trực quan kết hợp mã nguồn. Hỗ trợ định dạng văn bản, chèn bảng, hình ảnh và công thức Toán học LaTeX xem trước trực tiếp.',
    url: 'https://tool.lop12.com/edit-html',
    icon: '🌐',
    category: 'latex',
    categoryLabel: 'LaTeX, TikZ & Mã nguồn',
    badge: 'WYSIWYG · LaTeX',
    tags: ['html', 'mathjax', 'in pdf'],
    localTab: 'html',
  },
  {
    id: 'json-formatter',
    name: 'JSON Formatter & Validator trực tuyến',
    shortTitle: 'JSON Formatter & Validator',
    description:
      'Công cụ định dạng, kiểm tra lỗi (validate), làm đẹp (beautify), nén (minify) và xem cấu trúc cây (tree view) dữ liệu JSON trực tuyến.',
    url: 'https://tool.lop12.com/json-formatter',
    icon: '📦',
    category: 'latex',
    categoryLabel: 'LaTeX, TikZ & Mã nguồn',
    badge: 'Beautify · Tree',
    tags: ['json', 'validator', 'formatter'],
    localTab: 'json',
  },
  {
    id: 'pdf-tools',
    name: 'Công cụ xử lý PDF trực tuyến',
    shortTitle: 'Xử lý PDF trực tuyến',
    description:
      'Xử lý file PDF trực tuyến miễn phí: gộp nhiều file PDF, tách trang PDF thành nhiều file nhỏ và chuyển đổi từng trang PDF sang ảnh PNG chất lượng cao.',
    url: 'https://tool.lop12.com/pdf-tools',
    icon: '📑',
    category: 'exam',
    categoryLabel: 'Đề thi & Word / PDF',
    badge: 'Gộp · Tách · PNG',
    tags: ['pdf', 'gộp pdf', 'tách pdf'],
  },
];
