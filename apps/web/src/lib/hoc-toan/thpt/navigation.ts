// src/data/navigation.ts
// Cấu trúc bài học Toán 10, 11, 12 — dùng cho Sidebar

export interface Lesson {
  slug: string;
  title: string;
}

export interface Chapter {
  title: string;
  lessons: Lesson[];
}

export interface GradeNav {
  grade: 10 | 11 | 12;
  label: string;
  emoji: string;
  colorClass: 'red' | 'green' | 'blue';
  basePath: string;
  chapters: Chapter[];
}

export const navigation: GradeNav[] = [
  {
    grade: 12,
    label: 'Toán 12',
    emoji: '📕',
    colorClass: 'red',
    basePath: '/hoc-toan/lop-12',
    chapters: [
      {
        title: 'Chương I: Ứng dụng đạo hàm',
        lessons: [
          { slug: 'chuong-1/bai-1-tinh-don-dieu-cuc-tri', title: 'Bài 1: Tính đơn điệu & cực trị' },
          { slug: 'chuong-1/bai-2-gtln-gtnn', title: 'Bài 2: GTLN & GTNN của hàm số' },
          { slug: 'chuong-1/bai-3-duong-tiem-can', title: 'Bài 3: Đường tiệm cận' },
          { slug: 'chuong-1/bai-4-khao-sat-do-thi', title: 'Bài 4: Khảo sát & vẽ đồ thị' },
          { slug: 'chuong-1/bai-5-ung-dung-thuc-tien', title: 'Bài 5: Ứng dụng thực tiễn' },
          { slug: 'chuong-1/on-tap-chuong-1', title: 'Ôn chương 1 - Toán 12' },
        ],
      },
      {
        title: 'Chương II: Vectơ & tọa độ trong không gian',
        lessons: [
          { slug: 'chuong-2/bai-6-vecto-trong-khong-gian', title: 'Bài 6: Vectơ trong không gian' },
          { slug: 'chuong-2/bai-7-he-toa-do-khong-gian', title: 'Bài 7: Hệ tọa độ trong không gian' },
          { slug: 'chuong-2/bai-8-bieu-thuc-toa-do-cac-phep-toan-vecto', title: 'Bài 8: Biểu thức tọa độ các phép toán' },
          { slug: 'chuong-2/on-tap-chuong-2', title: 'Ôn chương 2 - Toán 12' },
        ],
      },
      {
        title: 'Chương III: Thống kê',
        lessons: [
          { slug: 'chuong-3/bai-9-khoang-bien-thien', title: 'Bài 9: Khoảng biến thiên & tứ phân vị' },
          { slug: 'chuong-3/bai-10-phuong-sai-do-lech', title: 'Bài 10: Phương sai & độ lệch chuẩn' },
          { slug: 'chuong-3/on-tap-chuong-3', title: 'Ôn chương 3 - Toán 12' },
        ],
      },
      {
        title: 'Chương IV: Nguyên hàm & Tích phân',
        lessons: [
          { slug: 'chuong-4/bai-11-nguyen-ham', title: 'Bài 11: Nguyên hàm' },
          { slug: 'chuong-4/bai-12-tich-phan', title: 'Bài 12: Tích phân' },
          { slug: 'chuong-4/bai-13-ung-dung-tich-phan', title: 'Bài 13: Ứng dụng hình học tích phân' },
          { slug: 'chuong-4/on-tap-chuong-4', title: 'Ôn chương 4 - Toán 12' },
        ],
      },
      {
        title: 'Chương V: Phương pháp tọa độ trong KG',
        lessons: [
          { slug: 'chuong-5/bai-14-pt-mat-phang', title: 'Bài 14: Phương trình mặt phẳng' },
          { slug: 'chuong-5/bai-15-pt-duong-thang', title: 'Bài 15: Phương trình đường thẳng' },
          { slug: 'chuong-5/bai-16-goc-trong-khong-gian', title: 'Bài 16: Góc trong không gian' },
          { slug: 'chuong-5/bai-17-pt-mat-cau', title: 'Bài 17: Phương trình mặt cầu' },
          { slug: 'chuong-5/on-tap-chuong-5', title: 'Ôn chương 5 - Toán 12' },
        ],
      },
      {
        title: 'Chương VI: Xác suất có điều kiện',
        lessons: [
          { slug: 'chuong-6/bai-18-xac-suat-co-dieu-kien', title: 'Bài 18: Xác suất có điều kiện' },
          { slug: 'chuong-6/bai-19-cong-thuc-bayes', title: 'Bài 19: Công thức Bayes' },
          { slug: 'chuong-6/on-tap-chuong-6', title: 'Ôn chương 6 - Toán 12' },
        ],
      },
      {
        title: '📚 Chuyên đề 1: Biến ngẫu nhiên rời rạc',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-1-bai-1-bien-ngau-nhien-roi-rac', title: 'CĐ1 - Bài 1: Biến ngẫu nhiên rời rạc & số đặc trưng' },
          { slug: 'chuyen-de/chuyen-de-1-bai-2-phan-bo-nhi-thuc', title: 'CĐ1 - Bài 2: Phân bố nhị thức và áp dụng' },
        ],
      },
      {
        title: '📚 Chuyên đề 2: Ứng dụng Toán học — Bài toán tối ưu',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-2-bai-3-quy-hoach-tuyen-tinh', title: 'CĐ2 - Bài 3: Quy hoạch tuyến tính' },
          { slug: 'chuyen-de/chuyen-de-2-bai-4-dao-ham-toi-uu', title: 'CĐ2 - Bài 4: Tối ưu hóa bằng đạo hàm' },
        ],
      },
      {
        title: '📚 Chuyên đề 3: Ứng dụng Toán học trong Tài chính',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-3-bai-5-tien-te-lai-suat', title: 'CĐ3 - Bài 5: Tiền tệ và Lãi suất' },
          { slug: 'chuyen-de/chuyen-de-3-bai-6-tin-dung-vay-no', title: 'CĐ3 - Bài 6: Tín dụng và Vay nợ' },
          { slug: 'chuyen-de/chuyen-de-3-bai-7-dau-tu-tai-chinh', title: 'CĐ3 - Bài 7: Đầu tư & Kế hoạch tài chính' },
        ],
      },
    ],
  },

  {
    grade: 11,
    label: 'Toán 11',
    emoji: '📗',
    colorClass: 'green',
    basePath: '/hoc-toan/lop-11',
    chapters: [
      {
        title: 'Chương I: Hàm số lượng giác và PT lượng giác',
        lessons: [
          { slug: 'chuong-1/bai-1-gia-tri-luong-giac', title: 'Bài 1: Giá trị lượng giác của góc lượng giác' },
          { slug: 'chuong-1/bai-2-cong-thuc-luong-giac', title: 'Bài 2: Công thức lượng giác' },
          { slug: 'chuong-1/bai-3-ham-so-luong-giac', title: 'Bài 3: Hàm số lượng giác' },
          { slug: 'chuong-1/bai-4-pt-luong-giac-co-ban', title: 'Bài 4: Phương Trình lượng giác cơ bản' },
          { slug: 'chuong-1/on-tap-chuong-1', title: 'Ôn chương 1 - Toán 11' },
        ],
      },
      {
        title: 'Chương II: Dãy số. Cấp số cộng và cấp số nhân',
        lessons: [
          { slug: 'chuong-2/bai-5-day-so', title: 'Bài 5: Dãy số' },
          { slug: 'chuong-2/bai-6-cap-so-cong', title: 'Bài 6: Cấp số cộng' },
          { slug: 'chuong-2/bai-7-cap-so-nhan', title: 'Bài 7: Cấp số nhân' },
          { slug: 'chuong-2/on-tap-chuong-2', title: 'Ôn chương 2 - Toán 11' },
        ],
      },
      {
        title: 'Chương III: Thống kê mẫu số liệu ghép nhóm',
        lessons: [
          { slug: 'chuong-3/bai-8-mau-so-lieu-ghep-nhom', title: 'Bài 8: Mẫu số liệu ghép nhóm' },
          { slug: 'chuong-3/bai-9-so-dac-trung-trung-tam', title: 'Bài 9: Các số đặc trưng đo xu thế trung tâm' },
          { slug: 'chuong-3/on-tap-chuong-3', title: 'Ôn chương 3 - Toán 11' },
        ],
      },
      {
        title: 'Chương IV: Quan hệ song song trong không gian',
        lessons: [
          { slug: 'chuong-4/bai-10-dt-va-mp', title: 'Bài 10: Đường Thẳng và Mặt Phẳng trong không gian' },
          { slug: 'chuong-4/bai-11-hai-dt-song-song', title: 'Bài 11: Hai đường thẳng song song' },
          { slug: 'chuong-4/bai-12-dt-va-mp-song-song', title: 'Bài 12: Đường Thẳng và Mặt Phẳng song song' },
          { slug: 'chuong-4/bai-13-hai-mp-song-song', title: 'Bài 13: Hai mặt phẳng song song' },
          { slug: 'chuong-4/bai-14-phep-chieu-song-song', title: 'Bài 14: Phép chiếu song song' },
          { slug: 'chuong-4/on-tap-chuong-4', title: 'Ôn chương 4 - Toán 11' },
        ],
      },
      {
        title: 'Chương V: Giới hạn. Hàm số liên tục',
        lessons: [
          { slug: 'chuong-5/bai-15-gioi-han-day-so', title: 'Bài 15: Giới hạn của dãy số' },
          { slug: 'chuong-5/bai-16-gioi-han-ham-so', title: 'Bài 16: Giới hạn của hàm số' },
          { slug: 'chuong-5/bai-17-ham-so-lien-tuc', title: 'Bài 17: Hàm số liên tục' },
          { slug: 'chuong-5/on-tap-chuong-5', title: 'Ôn chương 5 - Toán 11' },
        ],
      },
      {
        title: 'Chương VI: Hàm số mũ và hàm số lôgarit',
        lessons: [
          { slug: 'chuong-6/bai-18-luy-thua', title: 'Bài 18: Luỹ thừa với số mũ thực' },
          { slug: 'chuong-6/bai-19-logarit', title: 'Bài 19: Lôgarit' },
          { slug: 'chuong-6/bai-20-ham-so-mu-va-logarit', title: 'Bài 20: Hàm số mũ và lôgarit' },
          { slug: 'chuong-6/bai-21-pt-bpt-mu-logarit', title: 'Bài 21: Phương Trình, Bất Phương Trình mũ và lôgarit' },
          { slug: 'chuong-6/on-tap-chuong-6', title: 'Ôn chương 6 - Toán 11' },
        ],
      },
      {
        title: 'Chương VII: Quan hệ vuông góc trong KG',
        lessons: [
          { slug: 'chuong-7/bai-22-hai-dt-vuong-goc', title: 'Bài 22: Hai đường thẳng vuông góc' },
          { slug: 'chuong-7/bai-23-dt-vuong-goc-voi-mp', title: 'Bài 23: Đường Thẳng vuông góc với Mặt Phẳng' },
          { slug: 'chuong-7/bai-24-phep-chieu-vuong-goc-va-goc', title: 'Bài 24: Phép chiếu vuông góc. Góc' },
          { slug: 'chuong-7/bai-25-hai-mp-vuong-goc', title: 'Bài 25: Hai mặt phẳng vuông góc' },
          { slug: 'chuong-7/bai-26-khoang-cach', title: 'Bài 26: Khoảng cách' },
          { slug: 'chuong-7/bai-27-the-tich', title: 'Bài 27: Thể tích' },
          { slug: 'chuong-7/on-tap-chuong-7', title: 'Ôn chương 7 - Toán 11' },
        ],
      },
      {
        title: 'Chương VIII: Các quy tắc tính xác suất',
        lessons: [
          { slug: 'chuong-8/bai-28-bien-co-hop-giao-doc-lap', title: 'Bài 28: Biến cố hợp, giao, độc lập' },
          { slug: 'chuong-8/bai-29-cong-thuc-cong-xac-suat', title: 'Bài 29: Công thức cộng xác suất' },
          { slug: 'chuong-8/bai-30-cong-thuc-nhan-xac-suat', title: 'Bài 30: Công thức nhân xác suất' },
          { slug: 'chuong-8/on-tap-chuong-8', title: 'Ôn chương 8 - Toán 11' },
        ],
      },
      {
        title: 'Chương IX: Đạo hàm',
        lessons: [
          { slug: 'chuong-9/bai-31-dinh-nghia-va-y-nghia-cua-dao-ham', title: 'Bài 31: Định nghĩa và ý nghĩa của đạo hàm' },
          { slug: 'chuong-9/bai-32-cac-quy-tac-tinh-dao-ham', title: 'Bài 32: Các quy tắc tính đạo hàm' },
          { slug: 'chuong-9/bai-33-dao-ham-cap-hai', title: 'Bài 33: Đạo hàm cấp hai' },
          { slug: 'chuong-9/on-tap-chuong-9', title: 'Ôn chương 9 - Toán 11' },
        ],
      },
      {
        title: '📚 Chuyên đề 1: Phép biến hình trong mặt phẳng',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-1-bai-1-phep-bien-hinh', title: 'CĐ1 - Bài 1: Phép biến hình' },
          { slug: 'chuyen-de/chuyen-de-1-bai-2-phep-tinh-tien', title: 'CĐ1 - Bài 2: Phép tịnh tiến' },
          { slug: 'chuyen-de/chuyen-de-1-bai-3-phep-doi-xung-truc', title: 'CĐ1 - Bài 3: Phép đối xứng trục' },
          { slug: 'chuyen-de/chuyen-de-1-bai-4-phep-quay-doi-xung-tam', title: 'CĐ1 - Bài 4: Phép quay và phép đối xứng tâm' },
          { slug: 'chuyen-de/chuyen-de-1-bai-5-phep-doi-hinh', title: 'CĐ1 - Bài 5: Phép dời hình' },
          { slug: 'chuyen-de/chuyen-de-1-bai-6-phep-vi-tu', title: 'CĐ1 - Bài 6: Phép vị tự' },
          { slug: 'chuyen-de/chuyen-de-1-bai-7-phep-dong-dang', title: 'CĐ1 - Bài 7: Phép đồng dạng' },
        ],
      },
      {
        title: '📚 Chuyên đề 2: Lí thuyết đồ thị',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-2-bai-8-khai-niem-do-thi', title: 'CĐ2 - Bài 8: Một vài khái niệm cơ bản' },
          { slug: 'chuyen-de/chuyen-de-2-bai-9-euler-hamilton', title: 'CĐ2 - Bài 9: Đường đi Euler và đường đi Hamilton' },
          { slug: 'chuyen-de/chuyen-de-2-bai-10-duong-di-toi-uu', title: 'CĐ2 - Bài 10: Bài toán tìm đường đi tối ưu' },
        ],
      },
      {
        title: '📚 Chuyên đề 3: Một số yếu tố vẽ kĩ thuật',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-3-bai-11-hinh-chieu', title: 'CĐ3 - Bài 11: Hình chiếu vuông góc và trục đo' },
          { slug: 'chuyen-de/chuyen-de-3-bai-12-ban-ve-ki-thuat', title: 'CĐ3 - Bài 12: Bản vẽ kĩ thuật' },
        ],
      },
    ],
  },

  {
    grade: 10,
    label: 'Toán 10',
    emoji: '📘',
    colorClass: 'blue',
    basePath: '/hoc-toan/lop-10',
    chapters: [
      {
        title: 'Chương I: Mệnh đề và tập hợp',
        lessons: [
          { slug: 'chuong-1/bai-1-menh-de', title: 'Bài 1: Mệnh đề toán học' },
          { slug: 'chuong-1/bai-2-tap-hop', title: 'Bài 2: Tập hợp và các phép toán' },
          { slug: 'chuong-1/on-tap-chuong-1', title: 'Ôn chương 1 - Toán 10' },
        ],
      },
      {
        title: 'Chương II: Bất PT & hệ bất PT bậc nhất hai ẩn',
        lessons: [
          { slug: 'chuong-2/bai-3-bpt-bac-nhat-hai-an', title: 'Bài 3: Bất Phương Trình bậc nhất hai ẩn' },
          { slug: 'chuong-2/bai-4-he-bpt-bac-nhat-hai-an', title: 'Bài 4: Hệ bất Phương Trình bậc nhất hai ẩn' },
          { slug: 'chuong-2/on-tap-chuong-2', title: 'Ôn chương 2 - Toán 10' },
        ],
      },
      {
        title: 'Chương III: Hệ thức lượng trong tam giác',
        lessons: [
          { slug: 'chuong-3/bai-5-gtlg-0-180', title: 'Bài 5: Giá trị lượng giác từ 0° đến 180°' },
          { slug: 'chuong-3/bai-6-he-thuc-luong', title: 'Bài 6: Hệ thức lượng trong tam giác' },
          { slug: 'chuong-3/on-tap-chuong-3', title: 'Ôn chương 3 - Toán 10' },
        ],
      },
      {
        title: 'Chương IV: Vectơ',
        lessons: [
          { slug: 'chuong-4/bai-7-khai-niem-vecto', title: 'Bài 7: Các khái niệm mở đầu' },
          { slug: 'chuong-4/bai-8-tong-hieu-vecto', title: 'Bài 8: Tổng và hiệu của hai vectơ' },
          { slug: 'chuong-4/bai-9-tich-so-voi-vecto', title: 'Bài 9: Tích của một số với một vectơ' },
          { slug: 'chuong-4/bai-10-vecto-toa-do', title: 'Bài 10: Vectơ trong mặt phẳng tọa độ' },
          { slug: 'chuong-4/bai-11-tich-vo-huong', title: 'Bài 11: Tích vô hướng của hai vectơ' },
          { slug: 'chuong-4/on-tap-chuong-4', title: 'Ôn chương 4 - Toán 10' },
        ],
      },
      {
        title: 'Chương V: Thống kê không ghép nhóm',
        lessons: [
          { slug: 'chuong-5/bai-12-so-gan-dung-sai-so', title: 'Bài 12: Số gần đúng và sai số' },
          { slug: 'chuong-5/bai-13-so-dac-trung-trung-tam', title: 'Bài 13: Các số đặc trưng đo xu thế trung tâm' },
          { slug: 'chuong-5/bai-14-so-dac-trung-phan-tan', title: 'Bài 14: Các số đặc trưng đo độ phân tán' },
          { slug: 'chuong-5/on-tap-chuong-5', title: 'Ôn chương 5 - Toán 10' },
        ],
      },
      {
        title: 'Chương VI: Hàm số, đồ thị và ứng dụng',
        lessons: [
          { slug: 'chuong-6/bai-15-ham-so-do-thi', title: 'Bài 15: Hàm số và đồ thị' },
          { slug: 'chuong-6/bai-16-ham-so-bac-hai', title: 'Bài 16: Hàm số bậc hai' },
          { slug: 'chuong-6/bai-17-dau-tam-thuc-bac-hai', title: 'Bài 17: Dấu của tam thức bậc hai' },
          { slug: 'chuong-6/bai-18-pt-quy-ve-bac-hai', title: 'Bài 18: Phương Trình quy về bậc hai' },
          { slug: 'chuong-6/on-tap-chuong-6', title: 'Ôn chương 6 - Toán 10' },
        ],
      },
      {
        title: 'Chương VII: Phương pháp tọa độ trong MP',
        lessons: [
          { slug: 'chuong-7/bai-19-pt-duong-thang', title: 'Bài 19: Phương trình đường thẳng' },
          { slug: 'chuong-7/bai-20-vi-tri-tuong-doi-goc-kc', title: 'Bài 20: Vị trí tương đối, Góc & Khoảng cách' },
          { slug: 'chuong-7/bai-21-duong-tron-toa-do', title: 'Bài 21: Đường tròn trong Mặt Phẳng tọa độ' },
          { slug: 'chuong-7/bai-22-ba-duong-conic', title: 'Bài 22: Ba đường conic' },
          { slug: 'chuong-7/on-tap-chuong-7', title: 'Ôn chương 7 - Toán 10' },
        ],
      },
      {
        title: 'Chương VIII: Đại số tổ hợp',
        lessons: [
          { slug: 'chuong-8/bai-23-quy-tac-dem', title: 'Bài 23: Quy tắc đếm' },
          { slug: 'chuong-8/bai-24-hoan-vi-chinh-hop-to-hop', title: 'Bài 24: Hoán vị, chỉnh hợp và tổ hợp' },
          { slug: 'chuong-8/bai-25-nhi-thuc-newton', title: 'Bài 25: Nhị thức Newton' },
          { slug: 'chuong-8/on-tap-chuong-8', title: 'Ôn chương 8 - Toán 10' },
        ],
      },
      {
        title: 'Chương IX: Xác suất của biến cố',
        lessons: [
          { slug: 'chuong-9/bai-26-bien-co-xac-suat', title: 'Bài 26: Biến cố và định nghĩa xác suất' },
          { slug: 'chuong-9/bai-27-thuc-hanh-xac-suat', title: 'Bài 27: Thực hành tính xác suất' },
          { slug: 'chuong-9/on-tap-chuong-9', title: 'Ôn chương 9 - Toán 10' },
        ],
      },
      {
        title: '📚 Chuyên đề 1: Hệ phương trình bậc nhất ba ẩn',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-1-bai-1-he-phuong-trinh-bac-nhat-ba-an', title: 'CĐ1 - Bài 1: Hệ phương trình bậc nhất ba ẩn' },
          { slug: 'chuyen-de/chuyen-de-1-bai-2-ung-dung-he-phuong-trinh-bac-nhat-ba-an', title: 'CĐ1 - Bài 2: Ứng dụng hệ phương trình bậc nhất ba ẩn' },
        ],
      },
      {
        title: '📚 Chuyên đề 2: Phương pháp quy nạp toán học. Nhị thức Newton',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-2-bai-3-phuong-phap-quy-nap-toan-hoc', title: 'CĐ2 - Bài 3: Phương pháp quy nạp toán học' },
          { slug: 'chuyen-de/chuyen-de-2-bai-4-nhi-thuc-newton', title: 'CĐ2 - Bài 4: Nhị thức Newton' },
        ],
      },
      {
        title: '📚 Chuyên đề 3: Ba đường conic và ứng dụng',
        lessons: [
          { slug: 'chuyen-de/chuyen-de-3-bai-5-elip', title: 'CĐ3 - Bài 5: Elip' },
          { slug: 'chuyen-de/chuyen-de-3-bai-6-hypebol', title: 'CĐ3 - Bài 6: Hypebol' },
          { slug: 'chuyen-de/chuyen-de-3-bai-7-parabol', title: 'CĐ3 - Bài 7: Parabol' },
          { slug: 'chuyen-de/chuyen-de-3-bai-8-thong-nhat-conic', title: 'CĐ3 - Bài 8: Sự thống nhất giữa ba đường conic' },
        ],
      },
    ],
  },
];
