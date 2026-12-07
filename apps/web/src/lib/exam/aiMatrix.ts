export type MatrixMode = 'thpt2026' | 'midterm' | 'final' | 'lesson' | 'topic' | 'custom';
export type MathGrade = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | '11' | '12';
export type Semester = '1' | '2';

export const MATRIX_MODES: readonly { id: MatrixMode; label: string }[] = [
  { id: 'thpt2026', label: 'Thi TN THPT 2026' },
  { id: 'midterm', label: 'Thi giữa học kỳ (GHK)' },
  { id: 'final', label: 'Thi cuối học kỳ (HK)' },
  { id: 'lesson', label: 'Theo bài học' },
  { id: 'topic', label: 'Theo chủ đề' },
  { id: 'custom', label: 'Ma trận / yêu cầu tùy chỉnh' },
];

export const MATH_GRADES: readonly MathGrade[] = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
];

export function matrixContext(mode: MatrixMode, grade: MathGrade, semester: Semester): string {
  const label = MATRIX_MODES.find((item) => item.id === mode)?.label ?? 'Đề thi';
  if (mode === 'thpt2026') return `${label} - môn Toán`;
  const semesterLabel = mode === 'midterm' || mode === 'final' ? ` - học kỳ ${semester}` : '';
  return `${label} - Toán ${grade}${semesterLabel}`;
}

export function defaultMatrix(mode: MatrixMode, grade: MathGrade, semester: Semester): string {
  if (mode === 'custom') return '';
  const heading = matrixContext(mode, grade, semester);
  const gradeNum = Number(grade);

  if (mode === 'thpt2026') {
    return `${heading}
Thời gian: 90 phút. Tổng điểm: 10.
Phần I: 12 câu trắc nghiệm nhiều lựa chọn (mcq), 4 phương án, 1 đáp án đúng; 3 điểm.
Phần II: 4 câu đúng/sai (msq), mỗi câu 4 ý; 4 điểm.
Phần III: 6 câu trả lời ngắn (sa); 3 điểm.
Phạm vi: Chương trình GDPT 2018, chủ yếu Toán 12; bao quát hàm số và đạo hàm, nguyên hàm và tích phân, vectơ và tọa độ không gian, thống kê và xác suất.`;
  }

  if (gradeNum <= 5) {
    return `${heading}
Thời gian gợi ý: 40 phút. Tổng điểm: 10.
8 câu trắc nghiệm nhiều lựa chọn (mcq).
2 câu trả lời ngắn / điền số (sa).
2 câu tự luận giải bài toán có lời văn (tl).
Phạm vi: Chương trình Toán ${grade} (Kết nối tri thức), phù hợp học sinh tiểu học.`;
  }

  if (mode === 'lesson' || mode === 'topic') {
    return `${heading}
Thời gian gợi ý: 45 phút.
6 câu trắc nghiệm nhiều lựa chọn (mcq).
2 câu đúng/sai (msq), mỗi câu 4 ý.
2 câu trả lời ngắn (sa).
Mức độ gợi ý: 4 câu nhận biết, 4 câu thông hiểu, 2 câu vận dụng.
Chỉ sử dụng kiến thức của bài học/chủ đề được dán bên dưới.`;
  }

  return `${heading}
Thời gian gợi ý: 90 phút. Tổng điểm: 10.
Phần I: 12 câu trắc nghiệm nhiều lựa chọn (mcq); 3 điểm.
Phần II: 2 câu đúng/sai (msq), mỗi câu 4 ý; 2 điểm.
Phần III: 4 câu trả lời ngắn (sa); 2 điểm.
Phần IV: 3 câu tự luận (tl); 3 điểm.
Phạm vi: ${mode === 'midterm' ? 'các bài đã học đến giữa' : 'các bài đã học trong'} học kỳ ${semester}, Toán ${grade}.`;
}

export function buildMatrixPrompt(
  mode: MatrixMode,
  grade: MathGrade,
  semester: Semester,
  matrix: string,
  content: string,
  extra: string,
): string {
  return `TẠO ĐỀ TOÁN: ${matrixContext(mode, grade, semester)}.
MA TRẬN / YÊU CẦU BIÊN SOẠN:
${matrix.trim()}

NỘI DUNG BÀI HỌC / CHỦ ĐỀ / PHẠM VI KIẾN THỨC:
${content.trim() || 'Theo phạm vi trong ma trận.'}

YÊU CẦU BỔ SUNG:
${extra.trim() || 'Không có.'}

Tuân thủ số lượng, dạng câu, thời gian, chủ đề và mức độ trong ma trận.
${mode === 'thpt2026' ? 'Bắt buộc đúng 12 mcq + 4 msq (mỗi câu 4 ý) + 6 sa, thời gian 90 phút.' : 'Dùng đúng ma trận người dùng đã nhập; không đưa kiến thức ngoài lớp đã chọn.'}
Công thức dùng LaTeX trong $...$ hoặc $$...$$. Giải và kiểm tra đáp án; cung cấp lời giải chi tiết từng câu và từng ý đúng/sai.
HÌNH / ĐỒ THỊ / BẢNG BIẾN THIÊN:
- Nếu cần đồ thị/bảng biến thiên, dùng TikZ (\\begin{tikzpicture}...\\end{tikzpicture}) hoặc SVG tĩnh inline, chèn placeholder [[FIGURE:h1]] vào trường tương ứng và thêm mảng figures: [{"id":"h1","field":"question","format":"tikz"|"svg","code":"..."}].
Trả JSON theo schema hệ thống, có title, time_limit_minutes và questions.`;
}
