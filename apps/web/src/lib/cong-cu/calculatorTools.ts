export interface CalculatorTool {
  id: string;
  name: string;
  badge: string;
  hostLabel: string;
  description: string;
  url: string;
  tags: readonly string[];
}

export const CALCULATOR_TOOLS: readonly CalculatorTool[] = [
  {
    id: 'casio-580-vnx',
    name: 'Casio 580 vnx',
    badge: 'fx-580VN X',
    hostLabel: '580.toan1.com',
    description:
      'Giả lập máy tính khoa học Casio fx-580VN X trực tuyến: giải phương trình, hệ phương trình, bảng giá trị, lượng giác, logarit và thống kê.',
    url: 'https://580.toan1.com/',
    tags: ['Casio 580 vnx', 'fx-580VN X', 'Online'],
  },
  {
    id: 'casio-888gpt',
    name: 'Casio 888gpt',
    badge: '888GPT',
    hostLabel: 'casio.toan1.com',
    description:
      'Máy tính Casio 888gpt trực tuyến hỗ trợ tính toán nhanh, xử lý biểu thức đại số và luyện kỹ năng bấm máy cho học sinh THCS & THPT.',
    url: 'https://casio.toan1.com/',
    tags: ['Casio 888gpt', 'Tính toán', 'Online'],
  },
  {
    id: 'vinacal-680',
    name: 'Vinacal 680',
    badge: 'Vinacal 680',
    hostLabel: 'vinacal.toan1.com',
    description:
      'Giả lập máy tính cầm tay Vinacal 680 trực tuyến đầy đủ phím chức năng, hỗ trợ tính toán và thực hành bấm máy ngay trên trình duyệt.',
    url: 'https://vinacal.toan1.com/',
    tags: ['Vinacal 680', 'Giả lập', 'Online'],
  },
];
