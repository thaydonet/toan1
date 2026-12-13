import type { LearningCatalog } from './catalog-helpers';

export interface PrimaryGradeIndex {
  grade: number;
  title: string;
  textbook: string;
  periodicExamCount: number;
  chapters: Array<{
    slug: string;
    title: string;
    volume: number;
    lessons: Array<{
      slug: string;
      title: string;
      number: number;
      duration: number;
      questionCount: number;
    }>;
  }>;
}

export const primaryGradeIndex: PrimaryGradeIndex[] = [
  {
    "grade": 1,
    "title": "Toán 1",
    "textbook": "Kết nối tri thức với cuộc sống",
    "periodicExamCount": 4,
    "chapters": [
      {
        "slug": "lop-1-cd-1-cac-so-tu-0-den-10",
        "title": "Các số từ 0 đến 10",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-1-bai-1-cac-so-0-1-2-3-4-5",
            "title": "Các số 0, 1, 2, 3, 4, 5",
            "number": 1,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-2-cac-so-6-7-8-9-10",
            "title": "Các số 6, 7, 8, 9, 10",
            "number": 2,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-3-nhieu-hon-it-hon-bang-nhau",
            "title": "Nhiều hơn, ít hơn, bằng nhau",
            "number": 3,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-4-so-sanh-so",
            "title": "So sánh số",
            "number": 4,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-5-may-va-may",
            "title": "Mấy và mấy",
            "number": 5,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-6-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 6,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-2-lam-quen-voi-mot-so-hinh-phang",
        "title": "Làm quen với một số hình phẳng",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-1-bai-7-hinh-vuong-hinh-tron-hinh-tam-giac-hinh-chu-nhat",
            "title": "Hình vuông, hình tròn, hình tam giác, hình chữ nhật",
            "number": 7,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-8-thuc-hanh-lap-ghep-xep-hinh",
            "title": "Thực hành lắp ghép, xếp hình",
            "number": 8,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-9-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 9,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-3-phep-cong-phep-tru-trong-pham-vi-10",
        "title": "Phép cộng, phép trừ trong phạm vi 10",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-1-bai-10-phep-cong-trong-pham-vi-10",
            "title": "Phép cộng trong phạm vi 10",
            "number": 10,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-11-phep-tru-trong-pham-vi-10",
            "title": "Phép trừ trong phạm vi 10",
            "number": 11,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-12-bang-cong-bang-tru-trong-pham-vi-10",
            "title": "Bảng cộng, bảng trừ trong phạm vi 10",
            "number": 12,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-13-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 13,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-4-lam-quen-voi-mot-so-hinh-khoi",
        "title": "Làm quen với một số hình khối",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-1-bai-14-khoi-lap-phuong-khoi-hop-chu-nhat",
            "title": "Khối lập phương, khối hộp chữ nhật",
            "number": 14,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-15-vi-tri-dinh-huong-trong-khong-gian",
            "title": "Vị trí, định hướng trong không gian",
            "number": 15,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-16-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 16,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-5-on-tap-hoc-ki-1",
        "title": "Ôn tập học kì 1",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-1-bai-17-on-tap-cac-so-trong-pham-vi-10",
            "title": "Ôn tập các số trong phạm vi 10",
            "number": 17,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-18-on-tap-phep-cong-phep-tru-trong-pham-vi-10",
            "title": "Ôn tập phép cộng, phép trừ trong phạm vi 10",
            "number": 18,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-19-on-tap-hinh-hoc",
            "title": "Ôn tập hình học",
            "number": 19,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-20-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 20,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-6-cac-so-den-100",
        "title": "Các số đến 100",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-1-bai-21-so-co-hai-chu-so",
            "title": "Số có hai chữ số",
            "number": 21,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-22-so-sanh-so-co-hai-chu-so",
            "title": "So sánh số có hai chữ số",
            "number": 22,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-23-bang-cac-so-tu-1-den-100",
            "title": "Bảng các số từ 1 đến 100",
            "number": 23,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-24-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 24,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-7-do-dai-va-do-do-dai",
        "title": "Độ dài và đo độ dài",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-1-bai-25-dai-hon-ngan-hon",
            "title": "Dài hơn, ngắn hơn",
            "number": 25,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-26-don-vi-do-do-dai",
            "title": "Đơn vị đo độ dài",
            "number": 26,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-27-thuc-hanh-uoc-luong-va-do-do-dai",
            "title": "Thực hành ước lượng và đo độ dài",
            "number": 27,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-28-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 28,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-8-phep-cong-phep-tru-khong-nho-trong-pham-vi-100",
        "title": "Phép cộng, phép trừ (không nhớ) trong phạm vi 100",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-1-bai-29-phep-cong-so-co-hai-chu-so-voi-so-co-mot-chu-so",
            "title": "Phép cộng số có hai chữ số với số có một chữ số",
            "number": 29,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-30-phep-cong-so-co-hai-chu-so-voi-so-co-hai-chu-so",
            "title": "Phép cộng số có hai chữ số với số có hai chữ số",
            "number": 30,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-31-phep-tru-so-co-hai-chu-so-cho-so-co-mot-chu-so",
            "title": "Phép trừ số có hai chữ số cho số có một chữ số",
            "number": 31,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-32-phep-tru-so-co-hai-chu-so-cho-so-co-hai-chu-so",
            "title": "Phép trừ số có hai chữ số cho số có hai chữ số",
            "number": 32,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-33-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 33,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-9-thoi-gian-gio-va-lich",
        "title": "Thời gian, giờ và lịch",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-1-bai-34-xem-gio-dung-tren-dong-ho",
            "title": "Xem giờ đúng trên đồng hồ",
            "number": 34,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-35-cac-ngay-trong-tuan",
            "title": "Các ngày trong tuần",
            "number": 35,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-36-thuc-hanh-xem-lich-va-gio",
            "title": "Thực hành xem lịch và giờ",
            "number": 36,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-37-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 37,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-1-cd-10-on-tap-cuoi-nam",
        "title": "Ôn tập cuối năm",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-1-bai-38-on-tap-cac-so-va-phep-tinh-trong-pham-vi-10",
            "title": "Ôn tập các số và phép tính trong phạm vi 10",
            "number": 38,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-39-on-tap-cac-so-va-phep-tinh-trong-pham-vi-100",
            "title": "Ôn tập các số và phép tính trong phạm vi 100",
            "number": 39,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-40-on-tap-hinh-hoc-va-do-luong",
            "title": "Ôn tập hình học và đo lường",
            "number": 40,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-1-bai-41-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 41,
            "duration": 20,
            "questionCount": 10
          }
        ]
      }
    ]
  },
  {
    "grade": 2,
    "title": "Toán 2",
    "textbook": "Kết nối tri thức với cuộc sống",
    "periodicExamCount": 4,
    "chapters": [
      {
        "slug": "lop-2-cd-1-on-tap-va-bo-sung",
        "title": "Ôn tập và bổ sung",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-2-bai-1-on-tap-cac-so-den-100",
            "title": "Ôn tập các số đến 100",
            "number": 1,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-2-tia-so-so-lien-truoc-so-lien-sau",
            "title": "Tia số. Số liền trước, số liền sau",
            "number": 2,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-3-cac-thanh-phan-cua-phep-cong-phep-tru",
            "title": "Các thành phần của phép cộng, phép trừ",
            "number": 3,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-4-hon-kem-nhau-bao-nhieu",
            "title": "Hơn, kém nhau bao nhiêu",
            "number": 4,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-5-on-tap-phep-cong-phep-tru-khong-nho-trong-pham-v",
            "title": "Ôn tập phép cộng, phép trừ (không nhớ) trong phạm vi 100",
            "number": 5,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-6-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 6,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-2-phep-cong-phep-tru-trong-pham-vi-20",
        "title": "Phép cộng, phép trừ trong phạm vi 20",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-2-bai-7-phep-cong-qua-10-trong-pham-vi-20",
            "title": "Phép cộng (qua 10) trong phạm vi 20",
            "number": 7,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-8-bang-cong-qua-10",
            "title": "Bảng cộng (qua 10)",
            "number": 8,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-9-bai-toan-ve-them-bot-mot-so-don-vi",
            "title": "Bài toán về thêm, bớt một số đơn vị",
            "number": 9,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-10-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 10,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-11-phep-tru-qua-10-trong-pham-vi-20",
            "title": "Phép trừ (qua 10) trong phạm vi 20",
            "number": 11,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-12-bang-tru-qua-10",
            "title": "Bảng trừ (qua 10)",
            "number": 12,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-13-bai-toan-ve-nhieu-hon-it-hon-mot-so-don-vi",
            "title": "Bài toán về nhiều hơn, ít hơn một số đơn vị",
            "number": 13,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-14-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 14,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-3-lam-quen-voi-khoi-luong-dung-tich",
        "title": "Làm quen với khối lượng, dung tích",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-2-bai-15-ki-lo-gam",
            "title": "Ki-lô-gam",
            "number": 15,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-16-lit",
            "title": "Lít",
            "number": 16,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-17-thuc-hanh-va-trai-nghiem-voi-cac-don-vi-ki-lo-ga",
            "title": "Thực hành và trải nghiệm với các đơn vị ki-lô-gam, lít",
            "number": 17,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-18-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 18,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-4-phep-cong-phep-tru-co-nho-trong-pham-vi-100",
        "title": "Phép cộng, phép trừ (có nhớ) trong phạm vi 100",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-2-bai-19-phep-cong-co-nho-so-co-hai-chu-so-voi-so-co-mot",
            "title": "Phép cộng (có nhớ) số có hai chữ số với số có một chữ số",
            "number": 19,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-20-phep-cong-co-nho-so-co-hai-chu-so-voi-so-co-hai",
            "title": "Phép cộng (có nhớ) số có hai chữ số với số có hai chữ số",
            "number": 20,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-21-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 21,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-22-phep-tru-co-nho-so-co-hai-chu-so-cho-so-co-mot-c",
            "title": "Phép trừ (có nhớ) số có hai chữ số cho số có một chữ số",
            "number": 22,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-23-phep-tru-co-nho-so-co-hai-chu-so-cho-so-co-hai-c",
            "title": "Phép trừ (có nhớ) số có hai chữ số cho số có hai chữ số",
            "number": 23,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-24-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 24,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-5-lam-quen-voi-hinh-phang",
        "title": "Làm quen với hình phẳng",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-2-bai-25-diem-doan-thang-duong-thang-duong-cong-ba-diem-t",
            "title": "Điểm, đoạn thẳng, đường thẳng, đường cong, ba điểm thẳng hàng",
            "number": 25,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-26-duong-gap-khuc-hinh-tu-giac",
            "title": "Đường gấp khúc. Hình tứ giác",
            "number": 26,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-27-thuc-hanh-gap-cat-ghep-xep-hinh-ve-doan-thang",
            "title": "Thực hành gấp, cắt, ghép, xếp hình. Vẽ đoạn thẳng",
            "number": 27,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-28-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 28,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-6-ngay-gio-gio-phut-ngay-thang",
        "title": "Ngày – giờ, giờ – phút, ngày – tháng",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-2-bai-29-ngay-gio-gio-phut",
            "title": "Ngày – giờ, giờ – phút",
            "number": 29,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-30-ngay-thang",
            "title": "Ngày – tháng",
            "number": 30,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-31-thuc-hanh-va-trai-nghiem-xem-dong-ho-xem-lich",
            "title": "Thực hành và trải nghiệm xem đồng hồ, xem lịch",
            "number": 31,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-32-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 32,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-7-on-tap-hoc-ki-1",
        "title": "Ôn tập học kì 1",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-2-bai-33-on-tap-phep-cong-phep-tru-trong-pham-vi-20-100",
            "title": "Ôn tập phép cộng, phép trừ trong phạm vi 20, 100",
            "number": 33,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-34-on-tap-hinh-phang",
            "title": "Ôn tập hình phẳng",
            "number": 34,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-35-on-tap-do-luong",
            "title": "Ôn tập đo lường",
            "number": 35,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-36-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 36,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-8-phep-nhan-phep-chia",
        "title": "Phép nhân, phép chia",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-2-bai-37-phep-nhan",
            "title": "Phép nhân",
            "number": 37,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-38-thua-so-tich",
            "title": "Thừa số, tích",
            "number": 38,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-39-bang-nhan-2",
            "title": "Bảng nhân 2",
            "number": 39,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-40-bang-nhan-5",
            "title": "Bảng nhân 5",
            "number": 40,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-41-phep-chia",
            "title": "Phép chia",
            "number": 41,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-42-so-bi-chia-so-chia-thuong",
            "title": "Số bị chia, số chia, thương",
            "number": 42,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-43-bang-chia-2",
            "title": "Bảng chia 2",
            "number": 43,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-44-bang-chia-5",
            "title": "Bảng chia 5",
            "number": 44,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-45-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 45,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-9-lam-quen-voi-hinh-khoi",
        "title": "Làm quen với hình khối",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-2-bai-46-khoi-tru-khoi-cau",
            "title": "Khối trụ, khối cầu",
            "number": 46,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-47-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 47,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-10-cac-so-trong-pham-vi-1-000",
        "title": "Các số trong phạm vi 1 000",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-2-bai-48-don-vi-chuc-tram-nghin",
            "title": "Đơn vị, chục, trăm, nghìn",
            "number": 48,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-49-cac-so-tron-tram-tron-chuc",
            "title": "Các số tròn trăm, tròn chục",
            "number": 49,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-50-so-sanh-cac-so-tron-tram-tron-chuc",
            "title": "So sánh các số tròn trăm, tròn chục",
            "number": 50,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-51-so-co-ba-chu-so",
            "title": "Số có ba chữ số",
            "number": 51,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-52-viet-so-thanh-tong-cac-tram-chuc-don-vi",
            "title": "Viết số thành tổng các trăm, chục, đơn vị",
            "number": 52,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-53-so-sanh-cac-so-co-ba-chu-so",
            "title": "So sánh các số có ba chữ số",
            "number": 53,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-54-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 54,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-11-do-dai-va-don-vi-do-do-dai-tien-viet-nam",
        "title": "Độ dài và đơn vị đo độ dài. Tiền Việt Nam",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-2-bai-55-de-xi-met-met-ki-lo-met",
            "title": "Đề-xi-mét. Mét. Ki-lô-mét",
            "number": 55,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-56-gioi-thieu-tien-viet-nam",
            "title": "Giới thiệu tiền Việt Nam",
            "number": 56,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-57-thuc-hanh-va-trai-nghiem-do-do-dai",
            "title": "Thực hành và trải nghiệm đo độ dài",
            "number": 57,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-58-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 58,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-12-phep-cong-phep-tru-trong-pham-vi-1-000",
        "title": "Phép cộng, phép trừ trong phạm vi 1 000",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-2-bai-59-phep-cong-khong-nho-trong-pham-vi-1-000",
            "title": "Phép cộng (không nhớ) trong phạm vi 1 000",
            "number": 59,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-60-phep-cong-co-nho-trong-pham-vi-1-000",
            "title": "Phép cộng (có nhớ) trong phạm vi 1 000",
            "number": 60,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-61-phep-tru-khong-nho-trong-pham-vi-1-000",
            "title": "Phép trừ (không nhớ) trong phạm vi 1 000",
            "number": 61,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-62-phep-tru-co-nho-trong-pham-vi-1-000",
            "title": "Phép trừ (có nhớ) trong phạm vi 1 000",
            "number": 62,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-63-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 63,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-13-lam-quen-voi-yeu-to-thong-ke-xac-suat",
        "title": "Làm quen với yếu tố thống kê, xác suất",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-2-bai-64-thu-thap-phan-loai-kiem-dem-so-lieu",
            "title": "Thu thập, phân loại, kiểm đếm số liệu",
            "number": 64,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-65-bieu-do-tranh",
            "title": "Biểu đồ tranh",
            "number": 65,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-66-chac-chan-co-the-khong-the",
            "title": "Chắc chắn, có thể, không thể",
            "number": 66,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-67-thuc-hanh-va-trai-nghiem-thu-thap-phan-loai-kiem",
            "title": "Thực hành và trải nghiệm thu thập, phân loại, kiểm đếm số liệu",
            "number": 67,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-2-cd-14-on-tap-cuoi-nam",
        "title": "Ôn tập cuối năm",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-2-bai-68-on-tap-cac-so-trong-pham-vi-1-000",
            "title": "Ôn tập các số trong phạm vi 1 000",
            "number": 68,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-69-on-tap-phep-cong-phep-tru-trong-pham-vi-100",
            "title": "Ôn tập phép cộng, phép trừ trong phạm vi 100",
            "number": 69,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-70-on-tap-phep-cong-phep-tru-trong-pham-vi-1-000",
            "title": "Ôn tập phép cộng, phép trừ trong phạm vi 1 000",
            "number": 70,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-71-on-tap-phep-nhan-phep-chia",
            "title": "Ôn tập phép nhân, phép chia",
            "number": 71,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-72-on-tap-hinh-hoc",
            "title": "Ôn tập hình học",
            "number": 72,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-73-on-tap-do-luong",
            "title": "Ôn tập đo lường",
            "number": 73,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-74-on-tap-kiem-dem-so-lieu-va-lua-chon-kha-nang",
            "title": "Ôn tập kiểm đếm số liệu và lựa chọn khả năng",
            "number": 74,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-2-bai-75-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 75,
            "duration": 20,
            "questionCount": 10
          }
        ]
      }
    ]
  },
  {
    "grade": 3,
    "title": "Toán 3",
    "textbook": "Kết nối tri thức với cuộc sống",
    "periodicExamCount": 4,
    "chapters": [
      {
        "slug": "lop-3-cd-1-on-tap-va-bo-sung",
        "title": "Ôn tập và bổ sung",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-3-bai-1-on-tap-cac-so-den-1-000",
            "title": "Ôn tập các số đến 1 000",
            "number": 1,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-2-on-tap-phep-cong-phep-tru-trong-pham-vi-1-000",
            "title": "Ôn tập phép cộng, phép trừ trong phạm vi 1 000",
            "number": 2,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-3-tim-thanh-phan-trong-phep-cong-phep-tru",
            "title": "Tìm thành phần trong phép cộng, phép trừ",
            "number": 3,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-4-on-tap-bang-nhan-2-5-bang-chia-2-5",
            "title": "Ôn tập bảng nhân 2, 5, bảng chia 2, 5",
            "number": 4,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-5-bang-nhan-3-bang-chia-3",
            "title": "Bảng nhân 3, bảng chia 3",
            "number": 5,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-6-bang-nhan-4-bang-chia-4",
            "title": "Bảng nhân 4, bảng chia 4",
            "number": 6,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-7-on-tap-hinh-hoc-va-do-luong",
            "title": "Ôn tập hình học và đo lường",
            "number": 7,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-8-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 8,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-2-bang-nhan-bang-chia",
        "title": "Bảng nhân, bảng chia",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-3-bai-9-bang-nhan-6-bang-chia-6",
            "title": "Bảng nhân 6, bảng chia 6",
            "number": 9,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-10-bang-nhan-7-bang-chia-7",
            "title": "Bảng nhân 7, bảng chia 7",
            "number": 10,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-11-bang-nhan-8-bang-chia-8",
            "title": "Bảng nhân 8, bảng chia 8",
            "number": 11,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-12-bang-nhan-9-bang-chia-9",
            "title": "Bảng nhân 9, bảng chia 9",
            "number": 12,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-13-tim-thanh-phan-trong-phep-nhan-phep-chia",
            "title": "Tìm thành phần trong phép nhân, phép chia",
            "number": 13,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-14-mot-phan-may",
            "title": "Một phần mấy",
            "number": 14,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-15-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 15,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-3-lam-quen-voi-hinh-phang-hinh-khoi",
        "title": "Làm quen với hình phẳng, hình khối",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-3-bai-16-diem-o-giua-trung-diem-cua-doan-thang",
            "title": "Điểm ở giữa, trung điểm của đoạn thẳng",
            "number": 16,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-17-hinh-tron-tam-ban-kinh-duong-kinh-cua-hinh-tron",
            "title": "Hình tròn. Tâm, bán kính, đường kính của hình tròn",
            "number": 17,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-18-goc-goc-vuong-goc-khong-vuong",
            "title": "Góc, góc vuông, góc không vuông",
            "number": 18,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-19-hinh-tam-giac-hinh-tu-giac-hinh-chu-nhat-hinh-vu",
            "title": "Hình tam giác, hình tứ giác. Hình chữ nhật, hình vuông",
            "number": 19,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-20-thuc-hanh-ve-goc-vuong-ve-duong-tron-hinh-vuong",
            "title": "Thực hành vẽ góc vuông, vẽ đường tròn, hình vuông, hình chữ nhật và vẽ trang trí",
            "number": 20,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-21-khoi-lap-phuong-khoi-hop-chu-nhat",
            "title": "Khối lập phương, khối hộp chữ nhật",
            "number": 21,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-22-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 22,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-4-phep-nhan-phep-chia-trong-pham-vi-100",
        "title": "Phép nhân, phép chia trong phạm vi 100",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-3-bai-23-nhan-so-co-hai-chu-so-voi-so-co-mot-chu-so",
            "title": "Nhân số có hai chữ số với số có một chữ số",
            "number": 23,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-24-gap-mot-so-len-mot-so-lan",
            "title": "Gấp một số lên một số lần",
            "number": 24,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-25-phep-chia-het-phep-chia-co-du",
            "title": "Phép chia hết, phép chia có dư",
            "number": 25,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-26-chia-so-co-hai-chu-so-cho-so-co-mot-chu-so",
            "title": "Chia số có hai chữ số cho số có một chữ số",
            "number": 26,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-27-giam-mot-so-di-mot-so-lan",
            "title": "Giảm một số đi một số lần",
            "number": 27,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-28-bai-toan-giai-bang-hai-buoc-tinh",
            "title": "Bài toán giải bằng hai bước tính",
            "number": 28,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-29-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 29,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-5-mot-so-don-vi-do-do-dai-khoi-luong-dung-tich-nhi",
        "title": "Một số đơn vị đo độ dài, khối lượng, dung tích, nhiệt độ",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-3-bai-30-mi-li-met",
            "title": "Mi-li-mét",
            "number": 30,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-31-gam",
            "title": "Gam",
            "number": 31,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-32-mi-li-lit",
            "title": "Mi-li-lít",
            "number": 32,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-33-nhiet-do-don-vi-do-nhiet-do",
            "title": "Nhiệt độ. Đơn vị đo nhiệt độ",
            "number": 33,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-34-thuc-hanh-va-trai-nghiem-voi-cac-don-vi-mi-li-me",
            "title": "Thực hành và trải nghiệm với các đơn vị mi-li-mét, gam, mi-li-lít, độ C",
            "number": 34,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-35-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 35,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-6-phep-nhan-phep-chia-trong-pham-vi-1-000",
        "title": "Phép nhân, phép chia trong phạm vi 1 000",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-3-bai-36-nhan-so-co-ba-chu-so-voi-so-co-mot-chu-so",
            "title": "Nhân số có ba chữ số với số có một chữ số",
            "number": 36,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-37-chia-so-co-ba-chu-so-cho-so-co-mot-chu-so",
            "title": "Chia số có ba chữ số cho số có một chữ số",
            "number": 37,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-38-bieu-thuc-so-tinh-gia-tri-cua-bieu-thuc-so",
            "title": "Biểu thức số. Tính giá trị của biểu thức số",
            "number": 38,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-39-so-sanh-so-lon-gap-may-lan-so-be",
            "title": "So sánh số lớn gấp mấy lần số bé",
            "number": 39,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-40-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 40,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-7-on-tap-hoc-ki-1",
        "title": "Ôn tập học kì 1",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-3-bai-41-on-tap-phep-nhan-phep-chia-trong-pham-vi-100-1-0",
            "title": "Ôn tập phép nhân, phép chia trong phạm vi 100, 1 000",
            "number": 41,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-42-on-tap-bieu-thuc-so",
            "title": "Ôn tập biểu thức số",
            "number": 42,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-43-on-tap-hinh-hoc-va-do-luong",
            "title": "Ôn tập hình học và đo lường",
            "number": 43,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-44-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 44,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-8-cac-so-den-10-000",
        "title": "Các số đến 10 000",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-45-cac-so-co-bon-chu-so-so-10-000",
            "title": "Các số có bốn chữ số. Số 10 000",
            "number": 45,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-46-so-sanh-cac-so-trong-pham-vi-10-000",
            "title": "So sánh các số trong phạm vi 10 000",
            "number": 46,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-47-lam-quen-voi-chu-so-la-ma",
            "title": "Làm quen với chữ số La Mã",
            "number": 47,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-48-lam-tron-so-den-hang-chuc-hang-tram",
            "title": "Làm tròn số đến hàng chục, hàng trăm",
            "number": 48,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-49-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 49,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-9-chu-vi-dien-tich-mot-so-hinh-phang",
        "title": "Chu vi, diện tích một số hình phẳng",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-50-chu-vi-hinh-tam-giac-hinh-tu-giac-hinh-chu-nhat",
            "title": "Chu vi hình tam giác, hình tứ giác, hình chữ nhật, hình vuông",
            "number": 50,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-51-dien-tich-cua-mot-hinh-xang-ti-met-vuong",
            "title": "Diện tích của một hình. Xăng-ti-mét vuông",
            "number": 51,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-52-dien-tich-hinh-chu-nhat-dien-tich-hinh-vuong",
            "title": "Diện tích hình chữ nhật, diện tích hình vuông",
            "number": 52,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-53-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 53,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-10-cong-tru-nhan-chia-trong-pham-vi-10-000",
        "title": "Cộng, trừ, nhân, chia trong phạm vi 10 000",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-54-phep-cong-trong-pham-vi-10-000",
            "title": "Phép cộng trong phạm vi 10 000",
            "number": 54,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-55-phep-tru-trong-pham-vi-10-000",
            "title": "Phép trừ trong phạm vi 10 000",
            "number": 55,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-56-nhan-so-co-bon-chu-so-voi-so-co-mot-chu-so",
            "title": "Nhân số có bốn chữ số với số có một chữ số",
            "number": 56,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-57-chia-so-co-bon-chu-so-cho-so-co-mot-chu-so",
            "title": "Chia số có bốn chữ số cho số có một chữ số",
            "number": 57,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-58-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 58,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-11-cac-so-den-100-000",
        "title": "Các số đến 100 000",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-59-cac-so-co-nam-chu-so-so-100-000",
            "title": "Các số có năm chữ số. Số 100 000",
            "number": 59,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-60-so-sanh-cac-so-trong-pham-vi-100-000",
            "title": "So sánh các số trong phạm vi 100 000",
            "number": 60,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-61-lam-tron-so-den-hang-nghin-hang-chuc-nghin",
            "title": "Làm tròn số đến hàng nghìn, hàng chục nghìn",
            "number": 61,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-62-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 62,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-12-cong-tru-trong-pham-vi-100-000",
        "title": "Cộng, trừ trong phạm vi 100 000",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-63-phep-cong-trong-pham-vi-100-000",
            "title": "Phép cộng trong phạm vi 100 000",
            "number": 63,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-64-phep-tru-trong-pham-vi-100-000",
            "title": "Phép trừ trong phạm vi 100 000",
            "number": 64,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-65-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 65,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-13-xem-dong-ho-thang-nam-tien-viet-nam",
        "title": "Xem đồng hồ. Tháng – năm. Tiền Việt Nam",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-66-xem-dong-ho-thang-nam",
            "title": "Xem đồng hồ. Tháng – năm",
            "number": 66,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-67-thuc-hanh-xem-dong-ho-xem-lich",
            "title": "Thực hành xem đồng hồ, xem lịch",
            "number": 67,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-68-tien-viet-nam",
            "title": "Tiền Việt Nam",
            "number": 68,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-69-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 69,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-14-nhan-chia-trong-pham-vi-100-000",
        "title": "Nhân, chia trong phạm vi 100 000",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-70-nhan-so-co-nam-chu-so-voi-so-co-mot-chu-so",
            "title": "Nhân số có năm chữ số với số có một chữ số",
            "number": 70,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-71-chia-so-co-nam-chu-so-cho-so-co-mot-chu-so",
            "title": "Chia số có năm chữ số cho số có một chữ số",
            "number": 71,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-72-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 72,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-15-lam-quen-voi-yeu-to-thong-ke-xac-suat",
        "title": "Làm quen với yếu tố thống kê, xác suất",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-73-thu-thap-phan-loai-ghi-chep-so-lieu-bang-so-lieu",
            "title": "Thu thập, phân loại, ghi chép số liệu. Bảng số liệu",
            "number": 73,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-74-kha-nang-xay-ra-cua-mot-su-kien",
            "title": "Khả năng xảy ra của một sự kiện",
            "number": 74,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-75-thuc-hanh-va-trai-nghiem-thu-thap-phan-loai-ghi",
            "title": "Thực hành và trải nghiệm thu thập, phân loại, ghi chép số liệu, đọc bảng số liệu",
            "number": 75,
            "duration": 20,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-3-cd-16-on-tap-cuoi-nam",
        "title": "Ôn tập cuối năm",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-3-bai-76-on-tap-cac-so-trong-pham-vi-10-000-100-000",
            "title": "Ôn tập các số trong phạm vi 10 000, 100 000",
            "number": 76,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-77-on-tap-phep-cong-phep-tru-trong-pham-vi-100-000",
            "title": "Ôn tập phép cộng, phép trừ trong phạm vi 100 000",
            "number": 77,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-78-on-tap-phep-nhan-phep-chia-trong-pham-vi-100-000",
            "title": "Ôn tập phép nhân, phép chia trong phạm vi 100 000",
            "number": 78,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-79-on-tap-hinh-hoc-va-do-luong",
            "title": "Ôn tập hình học và đo lường",
            "number": 79,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-80-on-tap-bang-so-lieu-kha-nang-xay-ra-cua-mot-su-k",
            "title": "Ôn tập bảng số liệu, khả năng xảy ra của một sự kiện",
            "number": 80,
            "duration": 20,
            "questionCount": 10
          },
          {
            "slug": "lop-3-bai-81-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 81,
            "duration": 20,
            "questionCount": 10
          }
        ]
      }
    ]
  },
  {
    "grade": 4,
    "title": "Toán 4",
    "textbook": "Kết nối tri thức với cuộc sống",
    "periodicExamCount": 4,
    "chapters": [
      {
        "slug": "lop-4-cd-1-on-tap-va-bo-sung",
        "title": "Ôn tập và bổ sung",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-4-bai-1-on-tap-cac-so-den-100-000",
            "title": "Ôn tập các số đến 100 000",
            "number": 1,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-2-on-tap-cac-phep-tinh-trong-pham-vi-100-000",
            "title": "Ôn tập các phép tính trong phạm vi 100 000",
            "number": 2,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-3-so-chan-so-le",
            "title": "Số chẵn, số lẻ",
            "number": 3,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-4-bieu-thuc-chua-chu",
            "title": "Biểu thức chứa chữ",
            "number": 4,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-5-giai-bai-toan-co-ba-buoc-tinh",
            "title": "Giải bài toán có ba bước tính",
            "number": 5,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-6-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 6,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-2-goc-va-don-vi-do-goc",
        "title": "Góc và đơn vị đo góc",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-4-bai-7-do-goc-don-vi-do-goc",
            "title": "Đo góc, đơn vị đo góc",
            "number": 7,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-8-goc-nhon-goc-tu-goc-bet",
            "title": "Góc nhọn, góc tù, góc bẹt",
            "number": 8,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-9-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 9,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-3-so-co-nhieu-chu-so",
        "title": "Số có nhiều chữ số",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-4-bai-10-so-co-sau-chu-so-so-1-000-000",
            "title": "Số có sáu chữ số. Số 1 000 000",
            "number": 10,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-11-hang-va-lop",
            "title": "Hàng và lớp",
            "number": 11,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-12-cac-so-trong-pham-vi-lop-trieu",
            "title": "Các số trong phạm vi lớp triệu",
            "number": 12,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-13-lam-tron-so-den-hang-tram-nghin",
            "title": "Làm tròn số đến hàng trăm nghìn",
            "number": 13,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-14-so-sanh-cac-so-co-nhieu-chu-so",
            "title": "So sánh các số có nhiều chữ số",
            "number": 14,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-15-lam-quen-voi-day-so-tu-nhien",
            "title": "Làm quen với dãy số tự nhiên",
            "number": 15,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-16-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 16,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-4-mot-so-don-vi-do-dai-luong",
        "title": "Một số đơn vị đo đại lượng",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-4-bai-17-yen-ta-tan",
            "title": "Yến, tạ, tấn",
            "number": 17,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-18-de-xi-met-vuong-met-vuong-mi-li-met-vuong",
            "title": "Đề-xi-mét vuông, mét vuông, mi-li-mét vuông",
            "number": 18,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-19-giay-the-ki",
            "title": "Giây, thế kỉ",
            "number": 19,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-20-thuc-hanh-va-trai-nghiem-su-dung-mot-so-don-vi-d",
            "title": "Thực hành và trải nghiệm sử dụng một số đơn vị đo đại lượng",
            "number": 20,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-21-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 21,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-5-phep-cong-va-phep-tru",
        "title": "Phép cộng và phép trừ",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-4-bai-22-phep-cong-cac-so-co-nhieu-chu-so",
            "title": "Phép cộng các số có nhiều chữ số",
            "number": 22,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-23-phep-tru-cac-so-co-nhieu-chu-so",
            "title": "Phép trừ các số có nhiều chữ số",
            "number": 23,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-24-tinh-chat-giao-hoan-va-ket-hop-cua-phep-cong",
            "title": "Tính chất giao hoán và kết hợp của phép cộng",
            "number": 24,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-25-tim-hai-so-biet-tong-va-hieu-cua-hai-so-do",
            "title": "Tìm hai số biết tổng và hiệu của hai số đó",
            "number": 25,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-26-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 26,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-6-duong-thang-vuong-goc-duong-thang-song-song",
        "title": "Đường thẳng vuông góc. Đường thẳng song song",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-4-bai-27-hai-duong-thang-vuong-goc",
            "title": "Hai đường thẳng vuông góc",
            "number": 27,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-28-thuc-hanh-va-trai-nghiem-ve-hai-duong-thang-vuon",
            "title": "Thực hành và trải nghiệm vẽ hai đường thẳng vuông góc",
            "number": 28,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-29-hai-duong-thang-song-song",
            "title": "Hai đường thẳng song song",
            "number": 29,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-30-thuc-hanh-va-trai-nghiem-ve-hai-duong-thang-song",
            "title": "Thực hành và trải nghiệm vẽ hai đường thẳng song song",
            "number": 30,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-31-hinh-binh-hanh-hinh-thoi",
            "title": "Hình bình hành, hình thoi",
            "number": 31,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-32-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 32,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-7-on-tap-hoc-ki-1",
        "title": "Ôn tập học kì 1",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-4-bai-33-on-tap-cac-so-den-lop-trieu",
            "title": "Ôn tập các số đến lớp triệu",
            "number": 33,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-34-on-tap-phep-cong-phep-tru",
            "title": "Ôn tập phép cộng, phép trừ",
            "number": 34,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-35-on-tap-hinh-hoc",
            "title": "Ôn tập hình học",
            "number": 35,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-36-on-tap-do-luong",
            "title": "Ôn tập đo lường",
            "number": 36,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-37-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 37,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-8-phep-nhan-va-phep-chia",
        "title": "Phép nhân và phép chia",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-4-bai-38-nhan-voi-so-co-mot-chu-so",
            "title": "Nhân với số có một chữ số",
            "number": 38,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-39-chia-cho-so-co-mot-chu-so",
            "title": "Chia cho số có một chữ số",
            "number": 39,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-40-tinh-chat-giao-hoan-va-ket-hop-cua-phep-nhan",
            "title": "Tính chất giao hoán và kết hợp của phép nhân",
            "number": 40,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-41-nhan-chia-voi-10-100-1-000",
            "title": "Nhân, chia với 10, 100, 1 000, ...",
            "number": 41,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-42-tinh-chat-phan-phoi-cua-phep-nhan-doi-voi-phep-c",
            "title": "Tính chất phân phối của phép nhân đối với phép cộng",
            "number": 42,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-43-nhan-voi-so-co-hai-chu-so",
            "title": "Nhân với số có hai chữ số",
            "number": 43,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-44-chia-cho-so-co-hai-chu-so",
            "title": "Chia cho số có hai chữ số",
            "number": 44,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-45-thuc-hanh-va-trai-nghiem-uoc-luong-trong-tinh-to",
            "title": "Thực hành và trải nghiệm ước lượng trong tính toán",
            "number": 45,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-46-tim-so-trung-binh-cong",
            "title": "Tìm số trung bình cộng",
            "number": 46,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-47-bai-toan-lien-quan-den-rut-ve-don-vi",
            "title": "Bài toán liên quan đến rút về đơn vị",
            "number": 47,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-48-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 48,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-9-lam-quen-voi-yeu-to-thong-ke-xac-suat",
        "title": "Làm quen với yếu tố thống kê, xác suất",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-4-bai-49-day-so-lieu-thong-ke",
            "title": "Dãy số liệu thống kê",
            "number": 49,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-50-bieu-do-cot",
            "title": "Biểu đồ cột",
            "number": 50,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-51-so-lan-xuat-hien-cua-mot-su-kien",
            "title": "Số lần xuất hiện của một sự kiện",
            "number": 51,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-52-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 52,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-10-phan-so",
        "title": "Phân số",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-4-bai-53-khai-niem-phan-so",
            "title": "Khái niệm phân số",
            "number": 53,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-54-phan-so-va-phep-chia-so-tu-nhien",
            "title": "Phân số và phép chia số tự nhiên",
            "number": 54,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-55-tinh-chat-co-ban-cua-phan-so",
            "title": "Tính chất cơ bản của phân số",
            "number": 55,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-56-rut-gon-phan-so",
            "title": "Rút gọn phân số",
            "number": 56,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-57-quy-dong-mau-so-cac-phan-so",
            "title": "Quy đồng mẫu số các phân số",
            "number": 57,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-58-so-sanh-phan-so",
            "title": "So sánh phân số",
            "number": 58,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-59-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 59,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-11-phep-cong-phep-tru-phan-so",
        "title": "Phép cộng, phép trừ phân số",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-4-bai-60-phep-cong-phan-so",
            "title": "Phép cộng phân số",
            "number": 60,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-61-phep-tru-phan-so",
            "title": "Phép trừ phân số",
            "number": 61,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-62-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 62,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-12-phep-nhan-phep-chia-phan-so",
        "title": "Phép nhân, phép chia phân số",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-4-bai-63-phep-nhan-phan-so",
            "title": "Phép nhân phân số",
            "number": 63,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-64-phep-chia-phan-so",
            "title": "Phép chia phân số",
            "number": 64,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-65-tim-phan-so-cua-mot-so",
            "title": "Tìm phân số của một số",
            "number": 65,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-66-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 66,
            "duration": 22,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-4-cd-13-on-tap-cuoi-nam",
        "title": "Ôn tập cuối năm",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-4-bai-67-on-tap-so-tu-nhien",
            "title": "Ôn tập số tự nhiên",
            "number": 67,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-68-on-tap-phep-tinh-voi-so-tu-nhien",
            "title": "Ôn tập phép tính với số tự nhiên",
            "number": 68,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-69-on-tap-phan-so",
            "title": "Ôn tập phân số",
            "number": 69,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-70-on-tap-phep-tinh-voi-phan-so",
            "title": "Ôn tập phép tính với phân số",
            "number": 70,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-71-on-tap-hinh-hoc-va-do-luong",
            "title": "Ôn tập hình học và đo lường",
            "number": 71,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-72-on-tap-mot-so-yeu-to-thong-ke-va-xac-suat",
            "title": "Ôn tập một số yếu tố thống kê và xác suất",
            "number": 72,
            "duration": 22,
            "questionCount": 10
          },
          {
            "slug": "lop-4-bai-73-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 73,
            "duration": 22,
            "questionCount": 10
          }
        ]
      }
    ]
  },
  {
    "grade": 5,
    "title": "Toán 5",
    "textbook": "Kết nối tri thức với cuộc sống",
    "periodicExamCount": 4,
    "chapters": [
      {
        "slug": "lop-5-cd-1-on-tap-va-bo-sung",
        "title": "Ôn tập và bổ sung",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-5-bai-1-on-tap-so-tu-nhien",
            "title": "Ôn tập số tự nhiên",
            "number": 1,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-2-on-tap-cac-phep-tinh-voi-so-tu-nhien",
            "title": "Ôn tập các phép tính với số tự nhiên",
            "number": 2,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-3-on-tap-phan-so",
            "title": "Ôn tập phân số",
            "number": 3,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-4-phan-so-thap-phan",
            "title": "Phân số thập phân",
            "number": 4,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-5-on-tap-cac-phep-tinh-voi-phan-so",
            "title": "Ôn tập các phép tính với phân số",
            "number": 5,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-6-cong-tru-hai-phan-so-khac-mau-so",
            "title": "Cộng, trừ hai phân số khác mẫu số",
            "number": 6,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-7-hon-so",
            "title": "Hỗn số",
            "number": 7,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-8-on-tap-hinh-hoc-va-do-luong",
            "title": "Ôn tập hình học và đo lường",
            "number": 8,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-9-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 9,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-2-so-thap-phan",
        "title": "Số thập phân",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-5-bai-10-khai-niem-so-thap-phan",
            "title": "Khái niệm số thập phân",
            "number": 10,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-11-so-sanh-cac-so-thap-phan",
            "title": "So sánh các số thập phân",
            "number": 11,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-12-viet-so-do-dai-luong-duoi-dang-so-thap-phan",
            "title": "Viết số đo đại lượng dưới dạng số thập phân",
            "number": 12,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-13-lam-tron-so-thap-phan",
            "title": "Làm tròn số thập phân",
            "number": 13,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-14-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 14,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-3-mot-so-don-vi-do-dien-tich",
        "title": "Một số đơn vị đo diện tích",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-5-bai-15-ki-lo-met-vuong-hec-ta",
            "title": "Ki-lô-mét vuông. Héc-ta",
            "number": 15,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-16-cac-don-vi-do-dien-tich",
            "title": "Các đơn vị đo diện tích",
            "number": 16,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-17-thuc-hanh-va-trai-nghiem-voi-mot-so-don-vi-do-da",
            "title": "Thực hành và trải nghiệm với một số đơn vị đo đại lượng",
            "number": 17,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-18-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 18,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-4-cac-phep-tinh-voi-so-thap-phan",
        "title": "Các phép tính với số thập phân",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-5-bai-19-phep-cong-so-thap-phan",
            "title": "Phép cộng số thập phân",
            "number": 19,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-20-phep-tru-so-thap-phan",
            "title": "Phép trừ số thập phân",
            "number": 20,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-21-phep-nhan-so-thap-phan",
            "title": "Phép nhân số thập phân",
            "number": 21,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-22-phep-chia-so-thap-phan",
            "title": "Phép chia số thập phân",
            "number": 22,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-23-nhan-chia-so-thap-phan-voi-10-100-1-000-hoac-voi",
            "title": "Nhân, chia số thập phân với 10; 100; 1 000; ... hoặc với 0,1; 0,01; 0,001; ...",
            "number": 23,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-24-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 24,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-5-mot-so-hinh-phang-chu-vi-va-dien-tich",
        "title": "Một số hình phẳng. Chu vi và diện tích",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-5-bai-25-hinh-tam-giac-dien-tich-hinh-tam-giac",
            "title": "Hình tam giác. Diện tích hình tam giác",
            "number": 25,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-26-hinh-thang-dien-tich-hinh-thang",
            "title": "Hình thang. Diện tích hình thang",
            "number": 26,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-27-duong-tron-chu-vi-va-dien-tich-hinh-tron",
            "title": "Đường tròn. Chu vi và diện tích hình tròn",
            "number": 27,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-28-thuc-hanh-va-trai-nghiem-do-ve-lap-ghep-tao-hinh",
            "title": "Thực hành và trải nghiệm đo, vẽ, lắp ghép, tạo hình",
            "number": 28,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-29-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 29,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-6-on-tap-hoc-ki-1",
        "title": "Ôn tập học kì 1",
        "volume": 1,
        "lessons": [
          {
            "slug": "lop-5-bai-30-on-tap-so-thap-phan",
            "title": "Ôn tập số thập phân",
            "number": 30,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-31-on-tap-cac-phep-tinh-voi-so-thap-phan",
            "title": "Ôn tập các phép tính với số thập phân",
            "number": 31,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-32-on-tap-mot-so-hinh-phang",
            "title": "Ôn tập một số hình phẳng",
            "number": 32,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-33-on-tap-dien-tich-chu-vi-mot-so-hinh-phang",
            "title": "Ôn tập diện tích, chu vi một số hình phẳng",
            "number": 33,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-34-on-tap-do-luong",
            "title": "Ôn tập đo lường",
            "number": 34,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-35-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 35,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-7-ti-so-va-cac-bai-toan-lien-quan",
        "title": "Tỉ số và các bài toán liên quan",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-5-bai-36-ti-so-ti-so-phan-tram",
            "title": "Tỉ số. Tỉ số phần trăm",
            "number": 36,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-37-ti-le-ban-do-va-ung-dung",
            "title": "Tỉ lệ bản đồ và ứng dụng",
            "number": 37,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-38-tim-hai-so-khi-biet-tong-va-ti-so-cua-hai-so-do",
            "title": "Tìm hai số khi biết tổng và tỉ số của hai số đó",
            "number": 38,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-39-tim-hai-so-khi-biet-hieu-va-ti-so-cua-hai-so-do",
            "title": "Tìm hai số khi biết hiệu và tỉ số của hai số đó",
            "number": 39,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-40-tim-ti-so-phan-tram-cua-hai-so",
            "title": "Tìm tỉ số phần trăm của hai số",
            "number": 40,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-41-tim-gia-tri-phan-tram-cua-mot-so",
            "title": "Tìm giá trị phần trăm của một số",
            "number": 41,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-42-may-tinh-cam-tay",
            "title": "Máy tính cầm tay",
            "number": 42,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-43-thuc-hanh-va-trai-nghiem-su-dung-may-tinh-cam-ta",
            "title": "Thực hành và trải nghiệm sử dụng máy tính cầm tay",
            "number": 43,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-44-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 44,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-8-the-tich-don-vi-do-the-tich",
        "title": "Thể tích. Đơn vị đo thể tích",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-5-bai-45-the-tich-cua-mot-hinh",
            "title": "Thể tích của một hình",
            "number": 45,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-46-xang-ti-met-khoi-de-xi-met-khoi",
            "title": "Xăng-ti-mét khối. Đề-xi-mét khối",
            "number": 46,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-47-met-khoi",
            "title": "Mét khối",
            "number": 47,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-48-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 48,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-9-dien-tich-va-the-tich-cua-mot-so-hinh-khoi",
        "title": "Diện tích và thể tích của một số hình khối",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-5-bai-49-hinh-khai-trien-cua-hinh-lap-phuong-hinh-hop-chu",
            "title": "Hình khai triển của hình lập phương, hình hộp chữ nhật và hình trụ",
            "number": 49,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-50-dien-tich-xung-quanh-va-dien-tich-toan-phan-cua",
            "title": "Diện tích xung quanh và diện tích toàn phần của hình hộp chữ nhật",
            "number": 50,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-51-dien-tich-xung-quanh-va-dien-tich-toan-phan-cua",
            "title": "Diện tích xung quanh và diện tích toàn phần của hình lập phương",
            "number": 51,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-52-the-tich-cua-hinh-hop-chu-nhat",
            "title": "Thể tích của hình hộp chữ nhật",
            "number": 52,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-53-the-tich-cua-hinh-lap-phuong",
            "title": "Thể tích của hình lập phương",
            "number": 53,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-54-thuc-hanh-tinh-toan-va-uoc-luong-the-tich-mot-so",
            "title": "Thực hành tính toán và ước lượng thể tích một số hình khối",
            "number": 54,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-55-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 55,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-10-so-do-thoi-gian-van-toc-va-cac-bai-toan-lien-qua",
        "title": "Số đo thời gian, vận tốc và các bài toán liên quan đến chuyển động đều",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-5-bai-56-bang-don-vi-do-thoi-gian",
            "title": "Bảng đơn vị đo thời gian",
            "number": 56,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-57-cong-tru-so-do-thoi-gian",
            "title": "Cộng, trừ số đo thời gian",
            "number": 57,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-58-nhan-chia-so-do-thoi-gian",
            "title": "Nhân, chia số đo thời gian",
            "number": 58,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-59-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 59,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-60-van-toc-cua-chuyen-dong-deu",
            "title": "Vận tốc của chuyển động đều",
            "number": 60,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-61-quang-duong-cua-chuyen-dong-deu",
            "title": "Quãng đường của chuyển động đều",
            "number": 61,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-62-thoi-gian-cua-chuyen-dong-deu",
            "title": "Thời gian của chuyển động đều",
            "number": 62,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-63-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 63,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-11-mot-so-yeu-to-thong-ke-va-xac-suat",
        "title": "Một số yếu tố thống kê và xác suất",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-5-bai-64-bieu-do-hinh-quat-tron",
            "title": "Biểu đồ hình quạt tròn",
            "number": 64,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-65-ti-so-cua-so-lan-lap-lai-mot-su-kien-so-voi-tong",
            "title": "Tỉ số của số lần lặp lại một sự kiện so với tổng số lần thực hiện",
            "number": 65,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-66-thuc-hanh-va-trai-nghiem-thu-thap-phan-tich-bieu",
            "title": "Thực hành và trải nghiệm thu thập, phân tích, biểu diễn các số liệu thống kê",
            "number": 66,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-67-luyen-tap-chung",
            "title": "Luyện tập chung",
            "number": 67,
            "duration": 24,
            "questionCount": 10
          }
        ]
      },
      {
        "slug": "lop-5-cd-12-on-tap-cuoi-nam",
        "title": "Ôn tập cuối năm",
        "volume": 2,
        "lessons": [
          {
            "slug": "lop-5-bai-68-on-tap-so-tu-nhien-phan-so-so-thap-phan",
            "title": "Ôn tập số tự nhiên, phân số, số thập phân",
            "number": 68,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-69-on-tap-cac-phep-tinh-voi-so-tu-nhien-phan-so-so",
            "title": "Ôn tập các phép tính với số tự nhiên, phân số, số thập phân",
            "number": 69,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-70-on-tap-ti-so-ti-so-phan-tram",
            "title": "Ôn tập tỉ số, tỉ số phần trăm",
            "number": 70,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-71-on-tap-hinh-hoc",
            "title": "Ôn tập hình học",
            "number": 71,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-72-on-tap-do-luong",
            "title": "Ôn tập đo lường",
            "number": 72,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-73-on-tap-toan-chuyen-dong-deu",
            "title": "Ôn tập toán chuyển động đều",
            "number": 73,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-74-on-tap-mot-so-yeu-to-thong-ke-va-xac-suat",
            "title": "Ôn tập một số yếu tố thống kê và xác suất",
            "number": 74,
            "duration": 24,
            "questionCount": 10
          },
          {
            "slug": "lop-5-bai-75-on-tap-chung",
            "title": "Ôn tập chung",
            "number": 75,
            "duration": 24,
            "questionCount": 10
          }
        ]
      }
    ]
  }
];

export function buildPrimaryGradeIndex(catalogs: LearningCatalog[]): PrimaryGradeIndex[] {
  return catalogs.map((catalog) => ({
    grade: catalog.grade,
    title: catalog.title,
    textbook: catalog.textbook,
    periodicExamCount: catalog.periodicExams?.length ?? 0,
    chapters: catalog.chapters.map((chapter) => ({
      slug: chapter.slug,
      title: chapter.title,
      volume: chapter.volume,
      lessons: chapter.lessons.map((lesson) => ({
        slug: lesson.slug,
        title: lesson.title,
        number: lesson.number,
        duration: lesson.duration,
        questionCount: lesson.questions.length,
      })),
    })),
  }));
}
