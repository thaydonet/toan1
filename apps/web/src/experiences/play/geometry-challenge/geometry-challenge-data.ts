export interface GridPoint {
  x: number;
  y: number;
}

export interface GeometryAnchor extends GridPoint {
  label: string;
}

export interface GeometryLevel {
  id: string;
  level: number;
  title: string;
  prompt: string;
  anchors: readonly GeometryAnchor[];
  connectAnchors?: boolean;
  target: GridPoint;
  hint: string;
  explanation: string;
}

export const GRID_X_MIN = -5;
export const GRID_X_MAX = 5;
export const GRID_Y_MIN = -4;
export const GRID_Y_MAX = 4;

export const GEOMETRY_LEVELS: readonly GeometryLevel[] = [
  {
    id: 'gc-1',
    level: 1,
    title: 'Trung điểm đoạn thẳng',
    prompt: 'Đặt điểm vào trung điểm M của đoạn nối A(-2, 0) và B(4, 2).',
    anchors: [
      { label: 'A', x: -2, y: 0 },
      { label: 'B', x: 4, y: 2 },
    ],
    connectAnchors: true,
    target: { x: 1, y: 1 },
    hint: 'Trung điểm có tọa độ ((x_A + x_B)/2, (y_A + y_B)/2).',
    explanation: 'x_M = (-2 + 4)/2 = 1 và y_M = (0 + 2)/2 = 1 => M(1, 1).',
  },
  {
    id: 'gc-2',
    level: 2,
    title: 'Đỉnh thứ 4 của hình chữ nhật',
    prompt: 'Tìm đỉnh D để A(-3, -1), B(2, -1), C(2, 2), D tạo thành hình chữ nhật.',
    anchors: [
      { label: 'A', x: -3, y: -1 },
      { label: 'B', x: 2, y: -1 },
      { label: 'C', x: 2, y: 2 },
    ],
    connectAnchors: true,
    target: { x: -3, y: 2 },
    hint: 'D có cùng hoành độ với A và cùng tung độ với C.',
    explanation:
      'Cạnh AD song song với Oy nên x_D = -3; cạnh CD song song Ox nên y_D = 2 => D(-3, 2).',
  },
  {
    id: 'gc-3',
    level: 3,
    title: 'Đối xứng qua trục tung Oy',
    prompt: 'Đặt điểm đối xứng của A(-3, 2) qua trục tung Oy.',
    anchors: [{ label: 'A', x: -3, y: 2 }],
    target: { x: 3, y: 2 },
    hint: 'Đối xứng qua Oy đổi dấu hoành độ x và giữ nguyên tung độ y.',
    explanation: 'Qua trục Oy, (-3, 2) biến thành (3, 2).',
  },
  {
    id: 'gc-4',
    level: 4,
    title: 'Tam giác vuông cân',
    prompt:
      'Từ A(-2, -1) và B(2, -1), đặt điểm C ở phía trên B sao cho tam giác ABC vuông cân tại B.',
    anchors: [
      { label: 'A', x: -2, y: -1 },
      { label: 'B', x: 2, y: -1 },
    ],
    connectAnchors: true,
    target: { x: 2, y: 3 },
    hint: 'Độ dài AB = 4, nên BC cũng dài 4 đơn vị đi thẳng lên trên B.',
    explanation:
      'Vì AB = 4 theo phương ngang, điểm C thẳng đứng phía trên B(2, -1) 4 đơn vị là (2, 3).',
  },
  {
    id: 'gc-5',
    level: 5,
    title: 'Bộ ba Pytago 3-4-5',
    prompt:
      'Đặt điểm P nằm trên nửa dương trục hoành Ox (y = 0, x > 0) sao cho khoảng cách tới A(0, 3) bằng 5.',
    anchors: [{ label: 'A', x: 0, y: 3 }],
    target: { x: 4, y: 0 },
    hint: 'Tam giác vuông OAP có cạnh góc vuông OA = 3 và cạnh huyền AP = 5.',
    explanation: 'Theo định lý Pytago, OP = √(5² - 3²) = 4 nên P(4, 0).',
  },
];

export function evaluateGeometryAttempt(level: GeometryLevel, attempt: GridPoint): boolean {
  return attempt.x === level.target.x && attempt.y === level.target.y;
}

export function clampGridPoint(pt: GridPoint): GridPoint {
  return {
    x: Math.max(GRID_X_MIN, Math.min(GRID_X_MAX, Math.round(pt.x))),
    y: Math.max(GRID_Y_MIN, Math.min(GRID_Y_MAX, Math.round(pt.y))),
  };
}
