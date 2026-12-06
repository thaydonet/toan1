INSERT OR IGNORE INTO experiences (
  id, slug, title, summary, type, level, manifest_json, status
) VALUES
  (
    'function-explorer',
    'function-explorer',
    'Function Explorer',
    'Khám phá đồ thị hàm số với tham số a, b, c và điểm dò trực quan.',
    'explore',
    'school',
    '{"id":"function-explorer","slug":"function-explorer","type":"explore"}',
    'published'
  ),
  (
    'tangent-derivative',
    'tangent-derivative',
    'Tangent & Derivative',
    'Kéo điểm tiếp xúc và quan sát tiếp tuyến cùng đạo hàm.',
    'explore',
    'school',
    '{"id":"tangent-derivative","slug":"tangent-derivative","type":"explore"}',
    'published'
  ),
  (
    'vector-playground',
    'vector-playground',
    'Vector Playground',
    'Kéo vector 2D để quan sát cộng, trừ và tích vô hướng.',
    'explore',
    'beginner',
    '{"id":"vector-playground","slug":"vector-playground","type":"explore"}',
    'published'
  ),
  (
    'logic-puzzle',
    'logic-puzzle',
    'Logic Puzzle',
    '5 câu đố suy luận logic tăng dần độ khó.',
    'game',
    'beginner',
    '{"id":"logic-puzzle","slug":"logic-puzzle","type":"game"}',
    'published'
  );

INSERT OR IGNORE INTO challenges (
  id, slug, title, prompt_md, answer_config_json, difficulty, publish_at, status
) VALUES
  (
    'daily-derivative-sin',
    'daily-derivative-sin',
    'Đạo hàm & Tiếp tuyến tại x = 0',
    'Với hàm số f(x) = 2·sin(x), hệ số góc của tiếp tuyến tại x = 0 là bao nhiêu?',
    '{"topic":"Đạo hàm & Tiếp tuyến","options":["0","1","2","-2"],"correctIndex":2,"hint":"Đạo hàm của sin(x) là cos(x), và cos(0) = 1.","explanation":"Vì f''(x) = 2·cos(x), tại x = 0 ta có f''(0) = 2."}',
    2,
    '2026-12-01T00:00:00Z',
    'published'
  );
