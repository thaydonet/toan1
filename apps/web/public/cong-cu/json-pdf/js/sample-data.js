(function (ns) {
  'use strict';

  ns.SAMPLE_JSON = {
    question_type_id: 'Math-12',
    questions: [
      {
        type: 'mcq',
        question:
          "Cho hàm số $y = f(x)$ có đạo hàm $f'(x) = x(x-1)(x+2)^2$ với mọi $x \\in \\mathbb{R}$. Số điểm cực trị của hàm số đã cho là",
        option_a: '$1$',
        option_b: '$2$',
        option_c: '$3$',
        option_d: '$4$',
        correct_option: 'B',
        explanation: "$f'(x)=0$ có 2 nghiệm bội lẻ là $x=0, x=1$. Vậy hàm số có $2$ điểm cực trị.",
        is_dynamic: false,
      },
      {
        type: 'mcq',
        question:
          'Trong không gian $Oxyz$, cho vectơ $\\vec{u} = (!a:1:5!; -2; !b:1:4!)$. Độ dài của vectơ $\\vec{u}$ bằng',
        option_a: '$\\sqrt{{tinh: !a!*!a! + 4 + !b!*!b!}}$',
        option_b: '$\\sqrt{{tinh: !a!*!a! + !b!*!b!}}$',
        option_c: '${tinh: !a! + !b! + 2}$',
        option_d: '${tinh: !a!*!a! + 4 + !b!*!b!}$',
        correct_option: 'A',
        explanation:
          '$|\\vec{u}| = \\sqrt{!a!^2 + (-2)^2 + !b!^2} = \\sqrt{{tinh: !a!*!a! + 4 + !b!*!b!}}$.',
        is_dynamic: true,
      },
      {
        type: 'msq',
        question:
          'Cho hàm số $y = \\dfrac{2x-1}{x+1}$ có đồ thị $(C)$. Xét tính đúng sai của các mệnh đề sau:',
        option_a: 'Tập xác định của hàm số là $D = \\mathbb{R} \\setminus \\{-1\\}$.',
        option_b: 'Đồ thị $(C)$ có tiệm cận ngang là đường thẳng $y = 1$.',
        option_c: 'Hàm số đồng biến trên từng khoảng xác định.',
        option_d: 'Tâm đối xứng của đồ thị là điểm $I(-1; 2)$.',
        correct_option: 'A,C,D',
        explanation: 'a) Đúng. b) Sai (tiệm cận ngang $y=2$). c) Đúng. d) Đúng.',
        is_dynamic: false,
      },
      {
        type: 'sa',
        question: 'Tìm giá trị lớn nhất của hàm số $y = -x^3 + 3x + 2$ trên đoạn $[0; 2]$.',
        correct_option: '4',
        explanation: 'Đạt cực đại tại $x=1 \\in [0;2]$ với $y(1)=4$.',
        is_dynamic: false,
      },
      {
        type: 'tl',
        question: 'Giải phương trình $\\log_2(x^2 - 3x + 2) = 1$.',
        correct_option: '',
        explanation:
          'ĐK: $x^2-3x+2>0$. PT $\\Leftrightarrow x^2-3x=0 \\Leftrightarrow x=0$ hoặc $x=3$.',
        is_dynamic: false,
      },
    ],
  };
})((window.ExamPDF = window.ExamPDF || {}));
