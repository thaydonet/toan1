# TOAN1.COM --- MASTER SPECIFICATION

## Interactive Mathematics Universe

**Phiên bản:** 1.0\
**Ngày:** 04-12-2026\
**Trạng thái:** Product & Technical Baseline\
**Định vị:** Immersive · Experience-first · Free · Everyone

------------------------------------------------------------------------

# 0. Quyết định chiến lược đã chốt

  -----------------------------------------------------------------------
  Hạng mục                            Quyết định
  ----------------------------------- -----------------------------------
  Tên sản phẩm                        TOAN1.COM

  Định vị                             Interactive Mathematics Universe

  Giao diện                           Immersive -- một vũ trụ Toán học số

  Ưu tiên số 1                        Experience -- trải nghiệm tương tác
                                      phải xuất sắc

  Đối tượng                           Mọi người: học sinh, giáo viên,
                                      sinh viên, người yêu Toán và người
                                      cần Toán ứng dụng

  Mô hình                             Miễn phí; không xây paywall trong
                                      MVP

  Trải nghiệm                         Explore · Play · Create · Solve ·
                                      Learn

  Nội dung                            MDX + dữ liệu có cấu trúc

  Frontend                            Astro + React + TypeScript

  Đồ họa                              SVG/Canvas, JSXGraph; Three.js cho
                                      trải nghiệm 3D có chọn lọc

  Game                                Phaser; 2D trước, 3D sau

  Backend                             Cloudflare Workers

  Database                            Cloudflare D1

  Object storage                      Cloudflare R2

  Cache                               Cloudflare KV khi thực sự cần

  Tài khoản                           Để sau; MVP không bắt buộc đăng
                                      nhập

  Triển khai                          Cloudflare, ưu tiên chi phí thấp và
                                      có thể chạy tốt trên điện thoại
  -----------------------------------------------------------------------

**Điều không được thay đổi tùy tiện:** TOAN1 không phải một LMS truyền
thống, không phải bản sao booktoan.com/lop12.com, không lấy danh sách
lớp--chương--bài làm trang chủ, không bắt buộc đăng nhập trước khi trải
nghiệm và không dùng hiệu ứng 3D nặng chỉ để trang trí.

## Tóm tắt sản phẩm trong một câu

TOAN1 là một sân chơi/vũ trụ Toán học tương tác, nơi người dùng có thể
chạm, kéo, thay đổi tham số, mô phỏng, chơi thử thách, sáng tạo mô hình
và khám phá lời giải --- miễn phí, ngay trên trình duyệt.

------------------------------------------------------------------------

# 1. Product vision và nguyên tắc thiết kế

## 1.1 Tầm nhìn

**Mathematics is an experience. Explore the infinite.**

TOAN1 biến Toán học từ nội dung chỉ đọc thành những trải nghiệm có thể
thao tác. Người dùng không cần biết trước mình muốn học bài nào. Họ có
thể bắt đầu bằng một hiện tượng trực quan, một câu hỏi thú vị, một trò
chơi hoặc một công cụ.

## 1.2 Đối tượng

1.  Học sinh phổ thông: cần hiểu khái niệm, luyện tư duy, ôn tập và giải
    bài.
2.  Giáo viên: cần mô phỏng, hình minh họa, hoạt động trên lớp và tài
    nguyên chia sẻ.
3.  Sinh viên/người tự học: cần khám phá Toán học sâu hơn.
4.  Người yêu khoa học/sáng tạo: cần Math Art, fractal, hình học, mô
    hình 2D/3D.
5.  Người dùng phổ thông: cần máy tính, đồ thị, giải thích hoặc mô hình
    Toán ứng dụng.

Không ép toàn bộ người dùng vào một chương trình học duy nhất. Có thể
cung cấp bộ lọc cấp độ (cơ bản, phổ thông, nâng cao) và chương trình
Việt Nam như một lối đi riêng.

## 1.3 Năm trụ cột sản phẩm

-   **EXPLORE:** khám phá hiện tượng, mô phỏng, trực quan hóa.
-   **PLAY:** game Toán, puzzle, challenge, daily quest.
-   **CREATE:** tạo đồ thị, hình học, mô hình, Math Art và lưu/chia sẻ
    sản phẩm.
-   **SOLVE:** nhập bài toán, xem gợi ý, lời giải từng bước, kiểm tra và
    trực quan hóa.
-   **LEARN:** bài học có cấu trúc, lộ trình kiến thức, bài tập và tài
    nguyên giáo dục.

Năm trụ cột dùng chung Math Engine, hệ thống nội dung, giao diện và dữ
liệu; không phải năm ứng dụng độc lập.

## 1.4 Nguyên tắc UX bắt buộc

1.  **Touch-first:** thao tác cảm ứng tốt trên điện thoại.
2.  **Instant start:** mở trải nghiệm nhanh, không đăng ký.
3.  **Show, then explain:** cho người dùng tương tác trước, giải thích
    sau.
4.  **One primary action:** mỗi màn hình có một hành động chính rõ ràng.
5.  **Progressive complexity:** bắt đầu đơn giản, mở rộng khi người dùng
    cần.
6.  **Performance over spectacle:** hiệu ứng phải phục vụ hiểu biết,
    không được làm chậm.
7.  **Accessible:** bàn phím, tương phản, nhãn trợ năng, không phụ thuộc
    màu sắc duy nhất.
8.  **Shareable:** mỗi trải nghiệm có URL riêng, tiêu đề, mô tả và ảnh
    xem trước.
9.  **Free by default:** không paywall, không khóa nội dung cốt lõi.
10. **Mathematical correctness:** mọi kết quả quan trọng phải có kiểm
    thử hoặc kiểm chứng độc lập.

## 1.5 Không làm trong MVP

-   Không xây LMS đầy đủ với giáo viên/lớp học/điểm danh.
-   Không xây mạng xã hội, chat cộng đồng hoặc bảng xếp hạng toàn cầu
    phức tạp.
-   Không bắt buộc OAuth/tài khoản.
-   Không xây AI tự trị có quyền thực thi mã tùy ý.
-   Không chạy Python/TexType/OCR/native binaries trực tiếp trong
    Cloudflare Workers.
-   Không đưa mọi trải nghiệm vào WebGL/Three.js.
-   Không xây 3D game lớn trước khi có các trải nghiệm 2D chất lượng.
-   Không di chuyển hoặc thay thế nội dung WordPress hiện có.

------------------------------------------------------------------------

# 2. Cấu trúc sản phẩm và trải nghiệm

## 2.1 Trang chủ

Trang chủ là "cổng vào vũ trụ", không phải trang mục lục khóa học.

Thành phần đề xuất:

1.  **Hero Universe:** tiêu đề, mô tả ngắn và một mô hình/đồ thị tương
    tác nhẹ.
2.  **Explore now:** một trải nghiệm nổi bật có thể thao tác ngay.
3.  **Five portals:** Explore, Play, Create, Solve, Learn.
4.  **Daily Challenge:** một thử thách mỗi ngày.
5.  **Discoveries:** các trải nghiệm đang được quan tâm hoặc tuyển chọn.
6.  **Search:** tìm bằng chủ đề, công cụ, công thức hoặc câu hỏi tự
    nhiên.
7.  **Continue exploring:** chỉ hiện khi có lịch sử cục bộ hoặc tài
    khoản trong tương lai.

Không hiển thị menu dày đặc, danh sách hàng trăm bài học hoặc các khối
quảng bá không liên quan.

## 2.2 Explore --- khám phá

Mục tiêu: biến khái niệm Toán thành hiện tượng trực quan.

Các nhóm nội dung: - Functions & Graphs. - Calculus & Change. - Geometry
& Space. - Algebra & Patterns. - Probability & Statistics. - Number
Theory. - Fractals & Mathematical Art. - Mathematics in Real Life.

Mỗi Explore Experience cần có: - Một câu hỏi gợi tò mò. - Mô hình tương
tác. - Điều khiển rõ ràng (slider, input, drag). - Giải thích ngắn. -
Nhiệm vụ khám phá. - Công thức/định nghĩa có thể mở rộng. - Liên kết tới
nội dung học sâu hơn. - Nút reset và chia sẻ.

## 2.3 Play --- trò chơi

MVP ưu tiên game 2D: - Logic Puzzle. - Function Master. - Geometry
Challenge. - Number Patterns. - Probability Simulator. - Daily Math
Quest.

Mỗi game có: - Hướng dẫn trong 10--20 giây. - Vòng chơi ngắn. - Phản hồi
ngay. - Độ khó tăng dần. - Chế độ không giới hạn thời gian nếu phù
hợp. - Lưu điểm cục bộ; không yêu cầu tài khoản. - Tôn trọng người dùng:
không thiết kế gây nghiện, không dùng cơ chế cá cược.

Phaser chỉ tải ở route cần game. Không đưa Phaser vào bundle trang chủ.

## 2.4 Create --- sáng tạo

Các studio: - **Graph Studio:** nhập hàm, vẽ nhiều đồ thị, thay đổi tham
số. - **Geometry Studio:** dựng điểm, đường, đường tròn, vector và phép
biến hình. - **3D Studio:** tạo bề mặt, khối và hệ tọa độ trong các trải
nghiệm hỗ trợ. - **Formula Studio:** nhập và xem biểu thức. - **Math
Art:** tạo hình bằng hàm số, tham số, fractal.

Yêu cầu: - Undo/redo cơ bản. - Reset. - Xuất PNG/SVG nếu phù hợp. - Chia
sẻ bằng URL có cấu hình được mã hóa hoặc ID lưu trữ. - Không thực thi
JavaScript tùy ý từ nội dung người dùng.

## 2.5 Solve --- giải toán

MVP: - Nhập đề bằng văn bản. - Nhập công thức bằng editor hỗ trợ
LaTeX. - Dán ảnh: chỉ bật OCR khi đã có dịch vụ backend phù hợp; không
hứa độ chính xác tuyệt đối. - Phân tích đề và xác định dạng toán. - Đưa
gợi ý theo từng bước. - Trình bày lời giải LaTeX. - Kiểm tra kết quả
bằng công cụ tính toán phù hợp. - Sinh đồ thị/hình minh họa khi có
ích. - Tạo bài tương tự.

AI là lớp trợ giúp, không phải nguồn chân lý. Với phép tính/kết quả có
thể kiểm tra, phải dùng symbolic/numeric engine hoặc kiểm tra độc lập.
Không để mô hình tự nhận đã xác minh nếu chưa thực sự kiểm tra.

## 2.6 Learn --- học có hệ thống

Learn là một cổng nội dung, không phải cấu trúc toàn website.

Nội dung: - Toán phổ thông Việt Nam lớp 1--12. - Toán THPT và chương
trình GDPT 2018. - Kiến thức nền tảng, chủ đề liên môn, Toán ứng dụng. -
Bài học MDX có hình, SVG, mô phỏng và câu hỏi. - Bài luyện tập và đề
kiểm tra được tích hợp dần.

Người dùng có thể đi từ một Explore Experience sang bài học tương ứng,
hoặc từ bài học mở một mô phỏng.

## 2.7 Discovery Experience Schema

Mỗi trải nghiệm nên được mô tả bằng metadata thống nhất:

``` ts
export type ExperienceType =
  | "explore"
  | "game"
  | "studio"
  | "solver"
  | "lesson";

export interface ExperienceManifest {
  id: string;
  slug: string;
  title: string;
  summary: string;
  type: ExperienceType;
  level: "beginner" | "school" | "advanced";
  topics: string[];
  estimatedMinutes?: number;
  component: string;
  engine: string[];
  thumbnail: string;
  featured?: boolean;
  status: "draft" | "published";
}
```

Mỗi trải nghiệm phải có ID ổn định, slug, metadata SEO và schema
version. Không lưu component code thực thi trong database.

------------------------------------------------------------------------

# 3. Trải nghiệm mẫu bắt buộc cho MVP

Xây 12 trải nghiệm đầu tiên, nhưng chỉ phát hành những trải nghiệm đã
được kiểm thử kỹ.

    \# Trải nghiệm                Tương tác chính                    Công nghệ
  ---- -------------------------- ---------------------------------- -----------------------
     1 Function Explorer          kéo tham số, xem đồ thị            JSXGraph
     2 Tangent & Derivative       kéo điểm tiếp xúc                  JSXGraph
     3 Integral Area              thay đổi cận, quan sát diện tích   JSXGraph
     4 Vector Playground          kéo vector, cộng/trừ               SVG/JSXGraph
     5 Geometry Transform         quay, tịnh tiến, đối xứng          JSXGraph
     6 3D Surface Explorer        xoay bề mặt, đổi tham số           Three.js
     7 Fractal Explorer           zoom và đổi tham số                Canvas/WebGL
     8 Fibonacci & Golden Ratio   thay đổi số hạng                   SVG/Canvas
     9 Logic Puzzle               giải câu đố                        React
    10 Geometry Challenge         vượt thử thách                     Phaser
    11 Probability Lab            chạy mô phỏng ngẫu nhiên           React/Canvas
    12 Math Solver                nhập đề và nhận gợi ý              Workers + AI provider

MVP tối thiểu có thể phát hành với 5 trải nghiệm hoàn thiện: Function
Explorer, Tangent & Derivative, Vector Playground, Logic Puzzle và
Probability Lab. Các mục còn lại là backlog gần hạn, không phải lý do
trì hoãn launch.

------------------------------------------------------------------------

# 4. Kiến trúc kỹ thuật

## 4.1 Nguyên tắc kiến trúc

-   Modular monolith trước, không microservices sớm.
-   Astro chịu trách nhiệm routing, SEO, static content và shell.
-   React chỉ dùng cho vùng tương tác.
-   Math Engine độc lập với UI.
-   Cloudflare Workers là API/backend nhẹ.
-   D1 là dữ liệu quan hệ có cấu trúc.
-   R2 là object storage.
-   KV là cache/ephemeral data, không phải nguồn dữ liệu chuẩn.
-   Tách dịch vụ tính toán/OCR nặng khỏi Workers.
-   Tất cả tích hợp AI/OCR phải qua server-side proxy; không lộ API key
    trong trình duyệt.

## 4.2 Sơ đồ tổng thể

``` text
Browser / Mobile / PWA
        |
        v
Astro Web App (Cloudflare)
  |       |         |
  |       |         +--> Static MDX / SEO pages
  |       +------------> React Experience Islands
  |                         |
  |                         +--> Math Engine
  |                         +--> JSXGraph / SVG / Canvas
  |                         +--> Three.js (lazy)
  |                         +--> Phaser (lazy)
  |
  v
Cloudflare Worker API
  |          |           |
  v          v           v
  D1         R2          KV
  |
  +--> AI Provider Adapter --> External AI API
  |
  +--> Optional Compute/OCR Service (separate runtime)
```

## 4.3 Frontend

**Astro** - Render trang nội dung và trang trải nghiệm có metadata
tốt. - Static generation cho nội dung MDX. - SSR chỉ bật khi cần dữ liệu
động. - Islands architecture: chỉ hydrate phần tương tác. - Tách route
theo `/explore/`, `/play/`, `/create/`, `/solve/`, `/learn/`.

**React + TypeScript** - Component điều khiển, panel, slider, editor,
trạng thái tương tác. - Không đặt toàn bộ website trong một React SPA. -
State cục bộ trước; URL state cho cấu hình có thể chia sẻ.

**Rendering** - KaTeX cho công thức. - SVG/Canvas cho phần lớn hình học
và đồ thị nhẹ. - JSXGraph cho tương tác hình học/đồ thị. - Three.js chỉ
cho nội dung thực sự cần 3D. - Phaser chỉ tải ở game route.

## 4.4 Math Engine

Package trung tâm: `@toan1/math-engine`.

Các module: 1. `expression`: parse, normalize, validate biểu thức. 2.
`algebra`: thao tác đại số và phương trình được hỗ trợ. 3. `functions`:
hàm số, miền xác định, lấy mẫu đồ thị. 4. `calculus`: đạo hàm/tích phân
cho phạm vi được hỗ trợ. 5. `geometry`: primitives và phép biến hình 2D.
6. `vectors`: vector và phép toán vector. 7. `probability`: phân phối và
mô phỏng. 8. `numeric`: giải gần đúng, tolerance và sai số. 9.
`serialization`: cấu hình có version. 10. `validation`: kiểm tra đầu vào
và kết quả.

Không tự viết CAS toàn diện. Dùng thư viện toán phù hợp, bọc qua adapter
và ghi rõ phạm vi hỗ trợ. Có thể dùng mathjs cho biểu thức/numeric
operations; symbolic operations cần adapter tới thư viện phù hợp hoặc
compute service. Mọi biểu thức người dùng nhập phải được parse an toàn;
tuyệt đối không dùng `eval` hoặc `new Function`.

Ví dụ API nội bộ:

``` ts
const parsed = parseExpression("x^3 - 3*x");
const samples = sampleFunction(parsed, {
  variable: "x",
  min: -4,
  max: 4,
  samples: 500
});

const derivative = differentiate(parsed, "x");
```

API là ví dụ thiết kế; Codex phải kiểm tra thư viện thực tế, giấy phép,
khả năng chạy browser/Workers trước khi quyết định dependency.

## 4.5 Math Renderer

Package `@toan1/math-renderer`: - KaTeX rendering. - Inline/block
math. - SVG rendering helpers. - Sanitization và giới hạn input. -
Snapshot tests cho công thức. - Không tự chèn script vào nội dung MDX.

## 4.6 Visualization

Package `@toan1/visualization`: - Adapter thống nhất cho graph,
geometry, vector, chart và 3D. - Component nhận manifest/config thay vì
phụ thuộc nội dung cụ thể. - Resize, DPR và touch handling. - Pause
animation khi tab ẩn. - Reduced-motion mode. - Cleanup listeners,
observers, GPU resources. - Lazy-load renderer.

## 4.7 Game Engine

Package `@toan1/game-engine`: - Phaser game bootstrap. - Shared
score/event interface. - Game manifest. - Input abstraction cho
touch/mouse/keyboard. - Save local progress. - Không tải Phaser nếu
người dùng chưa mở game.

## 4.8 Backend API

Cloudflare Worker theo modular monolith:

``` text
/api/v1/health
/api/v1/experiences
/api/v1/challenges/today
/api/v1/challenges/:id/attempts
/api/v1/projects
/api/v1/solve
/api/v1/feedback
```

MVP có thể không cần endpoint user account. Những API cần tài khoản phải
được thiết kế sau, không giả lập bảo mật bằng ID phía client.

Worker responsibilities: - Validate request. - Rate limit các endpoint
nhạy cảm. - Kiểm tra kích thước payload. - Gọi D1/R2/KV. - Proxy AI. -
Không trả secret/API key về browser. - Log tối thiểu, tránh ghi đề bài
hoặc dữ liệu cá nhân nhạy cảm không cần thiết.

## 4.9 AI adapter

`AIProvider` là interface để thay đổi nhà cung cấp:

``` ts
interface AIProvider {
  generateSolution(input: {
    problem: string;
    level?: string;
    responseMode: "hint" | "steps" | "full";
  }): Promise<{
    explanation: string;
    latex?: string[];
    checks?: string[];
  }>;
}
```

Quy tắc: - API key chỉ nằm trong Worker secret. - Có timeout, giới hạn
token, rate limit và quota vận hành. - Không gửi request nếu người dùng
chưa bấm. - Ghi rõ AI có thể sai. - Ưu tiên gợi ý theo bước. - Kết quả
tính toán phải được kiểm tra bằng engine độc lập khi có thể. - Nếu AI
API không khả dụng, các tính năng Explore/Play/Create/Learn vẫn hoạt
động.

## 4.10 OCR và compute nặng

OCR ảnh toán, chuyển đổi DOCX/MathType/OMML, TexType hoặc xử lý native
không nằm trong Worker runtime. Thiết kế adapter để sau này kết nối một
dịch vụ riêng (container/VPS hoặc API chuyên dụng). Giai đoạn đầu có thể
chỉ hỗ trợ nhập văn bản/LaTeX. Không phụ thuộc OCR để ra mắt MVP.

## 4.11 Search và SEO

-   Mỗi Experience có URL ổn định.
-   Title, description, canonical, Open Graph.
-   Sitemap tự sinh.
-   JSON-LD phù hợp với loại nội dung; không khai báo sai structured
    data.
-   Nội dung giải thích có thể crawl được, không chỉ render trong
    canvas.
-   Search nội bộ MVP dùng index JSON được build từ manifest/MDX.
-   Không cần dịch vụ search bên ngoài ngay.

## 4.12 PWA và mobile

-   Responsive từ màn hình nhỏ.
-   PWA có thể cài đặt.
-   Cache shell và tài nguyên tĩnh.
-   Không cache API cá nhân hoặc dữ liệu riêng tư theo kiểu public.
-   Offline chỉ hỗ trợ các trải nghiệm đã được thiết kế rõ ràng cho
    offline.
-   Tối ưu thao tác kéo, zoom, slider và nút đủ lớn.

------------------------------------------------------------------------

# 5. Database design

## 5.1 Nguyên tắc

MVP không yêu cầu tài khoản. Nội dung chính ở MDX/Git. D1 lưu dữ liệu
động cần truy vấn: challenge, attempt ẩn danh, feedback và project được
chia sẻ nếu cần.

Không tạo bảng cho mọi thứ ngay từ đầu. Bảng user/profile/achievement có
thể thêm ở giai đoạn account.

## 5.2 Schema D1 đề xuất

``` sql
PRAGMA foreign_keys = ON;

CREATE TABLE experiences (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  type TEXT NOT NULL CHECK (
    type IN ('explore','game','studio','solver','lesson')
  ),
  level TEXT NOT NULL DEFAULT 'beginner',
  manifest_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft','published','archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_experiences_type_status
ON experiences(type, status);

CREATE TABLE challenges (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  prompt_md TEXT NOT NULL,
  answer_config_json TEXT,
  difficulty INTEGER NOT NULL DEFAULT 1
    CHECK (difficulty BETWEEN 1 AND 5),
  publish_at TEXT,
  expires_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','published','archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_challenges_publish
ON challenges(status, publish_at);

CREATE TABLE attempts (
  id TEXT PRIMARY KEY,
  challenge_id TEXT NOT NULL,
  anonymous_session_id TEXT,
  answer_json TEXT,
  is_correct INTEGER CHECK (is_correct IN (0,1)),
  score REAL,
  duration_ms INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (challenge_id) REFERENCES challenges(id)
);

CREATE INDEX idx_attempts_challenge
ON attempts(challenge_id, created_at);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  anonymous_session_id TEXT,
  slug TEXT UNIQUE,
  title TEXT NOT NULL,
  project_type TEXT NOT NULL,
  config_json TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('private','unlisted','public')),
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_projects_visibility
ON projects(visibility, updated_at);

CREATE TABLE feedback (
  id TEXT PRIMARY KEY,
  experience_id TEXT,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  contact TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (experience_id) REFERENCES experiences(id)
);
```

## 5.3 Account schema --- chỉ triển khai sau

``` sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_progress (
  user_id TEXT NOT NULL,
  experience_id TEXT NOT NULL,
  progress_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, experience_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (experience_id) REFERENCES experiences(id)
);

CREATE TABLE achievements (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  rule_json TEXT NOT NULL
);

CREATE TABLE user_achievements (
  user_id TEXT NOT NULL,
  achievement_id TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, achievement_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (achievement_id) REFERENCES achievements(id)
);
```

Authentication phải được thiết kế với session/token, cookie an toàn,
CSRF protection phù hợp, email verification khi cần và rate limiting.
Không tự chế hệ thống mật khẩu sơ sài.

## 5.4 Dữ liệu lưu ở đâu?

  Dữ liệu                     Nơi lưu
  --------------------------- ------------------------------------------
  Bài học/giải thích          MDX trong Git
  Manifest trải nghiệm        JSON/TS trong repo, sync sang D1 khi cần
  Ảnh/tài nguyên lớn          R2
  Cấu hình project nhỏ        D1 hoặc URL
  Project lớn/asset           D1 metadata + R2 object
  Cache                       KV
  Tiến trình chưa đăng nhập   LocalStorage/IndexedDB
  Tài khoản về sau            D1 + auth provider/session
  API key                     Worker secrets

Không lưu ảnh nhị phân lớn trong D1. Không dùng KV làm database giao
dịch.

------------------------------------------------------------------------

# 6. Cấu trúc repository

Đề xuất pnpm workspace + Turborepo hoặc workspace scripts đơn giản.
Không thêm công cụ build nếu chưa cần.

``` text
toan1/
├── apps/
│   ├── web/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   ├── components/
│   │   │   │   ├── shell/
│   │   │   │   ├── navigation/
│   │   │   │   └── experience/
│   │   │   ├── layouts/
│   │   │   ├── pages/
│   │   │   │   ├── index.astro
│   │   │   │   ├── explore/
│   │   │   │   ├── play/
│   │   │   │   ├── create/
│   │   │   │   ├── solve/
│   │   │   │   └── learn/
│   │   │   ├── content/
│   │   │   ├── styles/
│   │   │   └── lib/
│   │   ├── astro.config.mjs
│   │   └── package.json
│   └── api/
│       ├── src/
│       │   ├── index.ts
│       │   ├── routes/
│       │   ├── middleware/
│       │   ├── services/
│       │   ├── repositories/
│       │   └── validators/
│       ├── migrations/
│       └── wrangler.toml
├── packages/
│   ├── ui/
│   ├── math-engine/
│   ├── math-renderer/
│   ├── visualization/
│   ├── game-engine/
│   ├── experience-sdk/
│   ├── content-schema/
│   ├── shared/
│   └── config/
├── content/
│   ├── explore/
│   ├── lessons/
│   ├── challenges/
│   └── guides/
├── docs/
│   ├── MASTER_SPEC.md
│   ├── PRODUCT_VISION.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── DESIGN_SYSTEM.md
│   ├── ROADMAP.md
│   ├── ADR/
│   └── CODEX_SPRINTS.md
├── scripts/
├── tests/
├── .github/
│   └── workflows/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── .env.example
└── README.md
```

Codex phải giữ ranh giới package rõ ràng. Không để UI import trực tiếp
database implementation. Không để Math Engine phụ thuộc React, Astro,
Phaser hoặc Cloudflare.

------------------------------------------------------------------------

# 7. Design system --- Immersive Futuristic

## 7.1 Art direction

-   Nền chính: deep navy/near-black.
-   Màu nhấn: electric cyan, blue, violet; dùng có kiểm soát.
-   Typography: sans hiện đại, dễ đọc tiếng Việt; monospace cho tọa
    độ/công thức.
-   Card: translucent panel vừa phải, không lạm dụng glassmorphism.
-   Đồ họa: đường lưới, quỹ đạo, điểm sáng và hình học có ý nghĩa.
-   Motion: mượt, ngắn, có thể tắt.
-   Không dùng hiệu ứng neon dày đặc làm giảm khả năng đọc.

## 7.2 Design tokens

``` css
:root {
  --bg: #07111f;
  --surface: #101d30;
  --surface-raised: #172942;
  --text: #f4f7fb;
  --text-muted: #a8b8cc;
  --accent: #56c8ff;
  --accent-secondary: #8b7cff;
  --success: #54d6a0;
  --warning: #ffc46b;
  --danger: #ff7185;
  --border: rgba(180, 210, 245, 0.14);
  --radius-card: 1.25rem;
  --content-max: 1200px;
}
```

Đây là baseline; kiểm tra contrast và trạng thái focus trước khi chốt.

## 7.3 Motion rules

-   Ưu tiên CSS transform/opacity.
-   Tránh animation vô hạn không cần thiết.
-   Tôn trọng `prefers-reduced-motion`.
-   Không chạy mô phỏng nặng khi tab không hiển thị.
-   Không khóa cuộn trang để tạo hiệu ứng cinematic.
-   Trang chủ phải có nội dung và hành động hữu ích ngay cả khi WebGL
    không chạy.

## 7.4 Responsive

Thiết kế mobile-first: - Mobile: một cột, điều khiển dạng bottom sheet
hoặc panel gọn. - Tablet: hai vùng khi cần. - Desktop: canvas lớn +
panel điều khiển. - Canvas phải hỗ trợ touch và không chiếm toàn bộ màn
hình ngoài ý muốn.

------------------------------------------------------------------------

# 8. Performance, security, reliability

## 8.1 Performance budgets mục tiêu

Đây là mục tiêu kiểm thử, không phải cam kết đo được trước khi triển
khai: - Trang nội dung tĩnh: LCP mục tiêu dưới 2.5 giây trên điều kiện
kiểm thử hợp lý. - JS ban đầu càng nhỏ càng tốt; chỉ tải engine theo
route. - Không tải Three.js/Phaser trên trang không cần. - Hình ảnh dùng
định dạng hiện đại, kích thước phù hợp. - Trải nghiệm cơ bản dùng được
trên điện thoại tầm trung. - Có fallback nếu WebGL không hỗ trợ.

## 8.2 Security

-   Validate mọi input tại server.
-   Không dùng `eval`, `new Function` hoặc thực thi mã do người dùng
    cung cấp.
-   Sanitize MDX/HTML và nội dung render.
-   CORS chỉ cho origin cần thiết.
-   Rate limit solve/feedback/project endpoints.
-   Giới hạn body size, số lần gọi AI, timeout.
-   Secrets chỉ lưu ở Cloudflare Worker secrets.
-   Không log API key, session token hoặc dữ liệu không cần thiết.
-   CSP và security headers phù hợp.
-   Kiểm tra dependency và license.

## 8.3 Reliability

-   Các trang Learn/Explore tĩnh vẫn hoạt động khi API hoặc AI lỗi.
-   API có health endpoint.
-   Có error boundary cho React islands.
-   Có logging và thông báo lỗi hữu ích.
-   Migration D1 có version và rollback plan ở mức vận hành.
-   Có preview deployment trước production.
-   Không tự động sửa DNS hoặc cấu hình domain production bằng Codex.

------------------------------------------------------------------------

# 9. Content architecture và quản trị nội dung

## 9.1 MDX

Mỗi bài/trải nghiệm có frontmatter thống nhất:

``` yaml
---
title: "Khám phá đạo hàm"
slug: "kham-pha-dao-ham"
description: "Quan sát hệ số góc tiếp tuyến thay đổi."
type: "explore"
level: "school"
topics:
  - calculus
  - derivative
experienceId: "tangent-derivative"
published: true
---
```

MDX dùng cho giải thích, hướng dẫn và SEO. Tương tác được nhúng qua
component đã đăng ký, không cho phép arbitrary script.

## 9.2 Experience component contract

Mỗi experience: - Có manifest. - Có component React. - Có schema cấu
hình. - Có test logic cốt lõi. - Có trạng thái
loading/error/unsupported. - Có hướng dẫn sử dụng. - Có mô tả text thay
thế cho canvas. - Có metadata SEO.

## 9.3 Nội dung cũ

-   Không copy hàng loạt bài viết từ booktoan.com/lop12.com.
-   Chỉ chọn nội dung có giá trị và được phép tái sử dụng.
-   Chuyển nội dung thành trải nghiệm hoặc bài học có cấu trúc.
-   Giữ canonical/SEO của website nguồn; TOAN1 liên kết về nguồn hoặc
    xuất bản nội dung mới có giá trị bổ sung.
-   Không thay đổi hệ thống WordPress hiện tại trong dự án TOAN1.

------------------------------------------------------------------------

# 10. Analytics và tiêu chí thành công

Không tối ưu theo số lượng tính năng. Đo xem người dùng có thực sự tương
tác và quay lại không.

MVP metrics: - Experience start rate. - Interaction completion rate. -
Thời gian đến tương tác đầu tiên. - Tỷ lệ hoàn thành challenge. - Tỷ lệ
mở trải nghiệm thứ hai. - Return visits. - Tỷ lệ lỗi trên thiết bị
mobile. - Core Web Vitals.

Privacy: - Chỉ thu thập dữ liệu cần thiết. - Ưu tiên analytics tổng
hợp. - Không ghi nội dung bài toán cá nhân nếu không cần. - Công khai
chính sách dữ liệu khi triển khai analytics.

**North Star Metric đề xuất:** số lượt trải nghiệm Toán học có tương tác
thực sự hoàn thành mỗi tuần (Completed Meaningful Experiences / Week),
không phải pageviews đơn thuần.

------------------------------------------------------------------------

# 11. Roadmap triển khai theo sprint

Mỗi sprint dự kiến 1 tuần làm việc tập trung; thời gian thực tế phụ
thuộc chất lượng, kiểm thử và mức độ hoàn thiện. Không phát hành một
sprint chỉ vì code đã chạy.

## Sprint 0 --- Repository & project foundation

Deliverables: - Khởi tạo Git repository và pnpm workspace. - Astro +
React + TypeScript. - Lint, format, typecheck, test. - README,
`.env.example`. - Cloudflare preview configuration. - ADR cho các quyết
định kiến trúc.

Acceptance: - `pnpm install`, `pnpm dev`, `pnpm build` chạy. - CI chạy
lint/typecheck/test/build. - Không có secret trong repo. - Chưa đụng DNS
hoặc production domain.

## Sprint 1 --- Immersive design system & homepage

Deliverables: - Design tokens, typography, buttons, cards, navigation. -
Responsive shell. - Homepage immersive. - Năm portal. - Search UI ban
đầu. - Reduced-motion và fallback.

Acceptance: - Mobile/desktop dùng tốt. - Có CTA chính rõ ràng. - Không
có menu dài. - Không tải engine nặng ở homepage. - Nội dung trang chủ
vẫn hữu ích khi tắt animation.

## Sprint 2 --- Experience SDK & manifest

Deliverables: - ExperienceManifest schema. - Registry và route
generation. - Experience shell. - Loading/error/unsupported states. -
Metadata SEO.

Acceptance: - Thêm experience mới bằng manifest + component. - Không
phải sửa nhiều file trung tâm. - ID/slug duy nhất, schema validation. -
Có test registry.

## Sprint 3 --- Math Engine core

Deliverables: - Expression parsing an toàn. - Function sampling. -
Numeric utilities. - Domain/invalid-input handling cơ bản. -
Serialization có version. - Unit tests.

Acceptance: - Không dùng eval/new Function. - Có test trường hợp biên. -
Math Engine không phụ thuộc UI framework. - Tài liệu nêu rõ phạm vi hỗ
trợ và giới hạn.

## Sprint 4 --- Explore MVP

Deliverables: - Function Explorer. - Tangent & Derivative. - Vector
Playground. - Điều khiển cảm ứng. - Hướng dẫn và giải thích.

Acceptance: - Thay đổi tham số cập nhật đồ thị chính xác trong phạm vi
hỗ trợ. - Reset hoạt động. - Không tràn màn hình mobile. - Có fallback
nếu renderer lỗi.

## Sprint 5 --- Visualization & Create Studio

Deliverables: - Visualization adapters. - Graph Studio. - Geometry
Studio bản đầu. - URL state/share configuration. - Export SVG/PNG nếu ổn
định.

Acceptance: - Undo/reset hoặc thao tác khôi phục phù hợp. - Cấu hình có
schema version. - Không thực thi nội dung người dùng. - Có test
serialize/deserialize.

## Sprint 6 --- Play MVP

Deliverables: - Logic Puzzle. - Geometry Challenge 2D. - Daily
Challenge. - Điểm và tiến trình cục bộ.

Acceptance: - Game tải theo route. - Điều khiển touch/keyboard. - Có
hướng dẫn, phản hồi và trạng thái kết thúc. - Không yêu cầu tài khoản.

## Sprint 7 --- D1 & Worker API

Deliverables: - Worker API. - D1 migrations. - Challenge endpoint. -
Attempt/feedback endpoint. - Rate limiting và validation.

Acceptance: - Migration chạy trên local/preview. - API có schema
validation. - Có test cho success/error/rate limit. - Không ghi dữ liệu
không cần thiết.

## Sprint 8 --- Learn & MDX

Deliverables: - MDX content pipeline. - KaTeX. - Một nhóm bài học mẫu. -
Liên kết hai chiều Learn ↔ Explore. - Sitemap, metadata, structured data
phù hợp.

Acceptance: - Nội dung được crawl. - Công thức render đúng. - Không chạy
script tùy ý trong MDX. - Link nội bộ và canonical đúng.

## Sprint 9 --- AI Math beta

Deliverables: - AI provider adapter. - Solve text input. -
Hint/steps/full modes. - LaTeX output. - Server-side secrets, quota và
rate limit. - Verification adapter ban đầu.

Acceptance: - API key không xuất hiện trong browser. - Có timeout và xử
lý lỗi. - AI không tự tuyên bố xác minh nếu chưa kiểm tra. -
Explore/Play/Learn vẫn hoạt động khi AI tắt.

## Sprint 10 --- 3D, PWA & optimization

Deliverables: - Một 3D Surface Explorer có chọn lọc. - Lazy load
Three.js. - PWA baseline. - Performance audit. - Accessibility audit.

Acceptance: - 3D có fallback. - Không ảnh hưởng bundle route không dùng
3D. - Mobile tầm trung có trải nghiệm chấp nhận được. - Reduced-motion
hoạt động.

## Sprint 11 --- Public beta & launch readiness

Deliverables: - Nội dung và 5--12 experiences đã QA. -
Privacy/terms/contact. - Error monitoring. - SEO audit. -
Cross-browser/mobile test. - Production deployment checklist.

Acceptance: - Không có lỗi P0/P1 đã biết. - Có backup/migration plan. -
Có rollback deployment. - Chủ dự án duyệt trước khi thay đổi DNS hoặc
phát hành production.

## Giai đoạn sau MVP

-   Account, cloud sync, achievements.
-   OCR ảnh toán.
-   Math Converter dùng chung với Quiz Bank.
-   Dịch vụ compute/OCR riêng.
-   Thêm nội dung Toán 1--12.
-   Thư viện project cộng đồng có moderation.
-   Game 3D và các mô phỏng nâng cao.

------------------------------------------------------------------------

# 12. MASTER PROMPT --- Codex / OpenCode

Sao chép toàn bộ phần dưới đây vào Codex/OpenCode sau khi mở repository
TOAN1.

## Vai trò

Bạn là Principal Product Engineer, Software Architect và Senior
Frontend/Backend Developer. Nhiệm vụ là xây dựng TOAN1.COM theo tài liệu
`docs/MASTER_SPEC.md`.

## Mục tiêu sản phẩm

Xây dựng **TOAN1.COM -- Interactive Mathematics Universe**, một sản phẩm
Toán học tương tác immersive, miễn phí, dành cho mọi người.

Năm trụ cột: 1. Explore 2. Play 3. Create 4. Solve 5. Learn

Ưu tiên cao nhất là trải nghiệm tương tác có chất lượng, chạy tốt trên
điện thoại và desktop. Không biến sản phẩm thành LMS truyền thống hoặc
website danh sách bài viết.

## Công nghệ chuẩn

-   Astro
-   React
-   TypeScript
-   pnpm workspace
-   Cloudflare Workers
-   D1
-   R2
-   KV khi cần
-   MDX
-   KaTeX
-   JSXGraph
-   Three.js lazy-loaded
-   Phaser lazy-loaded
-   Vitest và Playwright phù hợp với phạm vi test

Trước khi thêm package, kiểm tra phiên bản hiện hành, tương thích
runtime, giấy phép và bundle impact. Không tự ý đổi stack.

## Quy tắc làm việc bắt buộc

1.  Đọc toàn bộ `docs/MASTER_SPEC.md`, `docs/ROADMAP.md`, `README.md` và
    ADR hiện có trước khi code.
2.  Kiểm tra repository hiện tại; không ghi đè hoặc xóa code chưa hiểu.
3.  Làm đúng một sprint tại một thời điểm.
4.  Trước khi code, viết kế hoạch sprint, danh sách file dự kiến và rủi
    ro.
5.  Không tự ý mở rộng scope.
6.  Không tạo tính năng giả hoặc nút không hoạt động.
7.  Không dùng `eval`, `new Function` hoặc thực thi mã người dùng.
8.  Không đưa API key vào frontend.
9.  Không triển khai account trước giai đoạn đã định.
10. Không bắt buộc đăng nhập.
11. Không tải Phaser/Three.js trên route không cần.
12. Không xây microservices sớm.
13. Không đưa OCR/Textract/native binaries vào Workers.
14. Không tự đổi DNS, domain, production secrets hoặc production
    database.
15. Không xóa dữ liệu hoặc chạy migration phá hủy nếu chưa được chủ dự
    án phê duyệt.
16. Không đánh dấu sprint hoàn thành khi chưa chạy test và build.
17. Nếu yêu cầu mâu thuẫn với MASTER SPEC, dừng và nêu rõ mâu thuẫn thay
    vì tự quyết định.
18. Ưu tiên code dễ đọc, module nhỏ, type rõ ràng và test có ý nghĩa.

## Quy trình cho mỗi sprint

### A. Inspect

-   Đọc tài liệu.
-   Kiểm tra git status.
-   Kiểm tra package và cấu trúc.
-   Xác định phần đã có, phần thiếu.
-   Không giả định code chưa tồn tại.

### B. Plan

Tạo `docs/sprints/SPRINT-N-PLAN.md` gồm: - Mục tiêu. - Phạm vi. - Ngoài
phạm vi. - File/module dự kiến. - Acceptance criteria. - Test plan. -
Rủi ro và phương án xử lý.

### C. Implement

-   Code theo module.
-   Không tạo abstraction quá mức.
-   Giữ public API ổn định.
-   Cập nhật tài liệu và `.env.example` nếu cần.
-   Không commit secret.

### D. Verify

Chạy các lệnh phù hợp: - install/check dependencies - lint - typecheck -
unit tests - build - e2e tests nếu sprint có UI flow

Nếu lệnh lỗi, sửa hoặc ghi rõ nguyên nhân. Không che giấu lỗi bằng cách
bỏ test.

### E. Review

Kiểm tra: - UX desktop/mobile. - Accessibility. - Security. -
Performance. - Math correctness. - SEO nếu có trang public. -
Regression.

### F. Report

Tạo `docs/sprints/SPRINT-N-REPORT.md`: - Đã hoàn thành. - File thay
đổi. - Kiến trúc/API mới. - Lệnh test đã chạy và kết quả. - Việc chưa
hoàn thành. - Rủi ro. - Hướng dẫn chạy thử. - Đề xuất sprint tiếp theo.

Chỉ kết luận DONE khi toàn bộ acceptance criteria đạt. Nếu chưa đạt, báo
PARTIAL/BLOCKED.

## Definition of Done chung

-   Code type-safe.
-   Lint/typecheck/build pass.
-   Có test cho logic quan trọng.
-   Không có secret.
-   Không có nút giả.
-   Mobile và desktop dùng được.
-   Không làm hỏng route hiện có.
-   Tài liệu được cập nhật.
-   Không tự triển khai production.

## Lệnh bắt đầu

**Bắt đầu Sprint 0 בלבד.** Đọc tài liệu, inspect repository, tạo plan,
thiết lập nền tảng và chạy toàn bộ kiểm tra. Không làm Sprint 1 trong
cùng lượt. Kết thúc bằng báo cáo Sprint 0 và chờ chủ dự án duyệt.

------------------------------------------------------------------------

# 13. Prompt riêng cho từng sprint

Dùng từng prompt sau sau khi sprint trước được duyệt.

## Sprint 0 --- Foundation

``` text
Thực hiện Sprint 0 theo docs/MASTER_SPEC.md.
Inspect repository trước. Khởi tạo hoặc hoàn thiện pnpm workspace,
Astro + React + TypeScript, lint, format, typecheck, test, build,
CI và Cloudflare preview config.
Tạo README, .env.example và ADR.
Không làm UI sản phẩm, không đổi DNS, không deploy production.
Chạy kiểm tra, tạo SPRINT-0-REPORT.md và dừng.
```

## Sprint 1 --- Immersive Homepage

``` text
Thực hiện Sprint 1 theo MASTER SPEC.
Xây dựng design tokens, responsive shell, typography,
navigation tối giản và homepage immersive futuristic.
Homepage phải có một trải nghiệm nổi bật, năm portal
Explore/Play/Create/Solve/Learn và Daily Challenge.
Ưu tiên tải nhanh, touch-first, reduced-motion và fallback.
Không tải Phaser/Three.js trên homepage.
Kiểm tra mobile/desktop, screenshot hoặc browser test nếu có.
Báo cáo và dừng sau Sprint 1.
```

## Sprint 2 --- Experience SDK

``` text
Thực hiện Sprint 2.
Thiết kế ExperienceManifest schema, registry, route mapping,
experience shell, metadata SEO và loading/error/unsupported states.
Thêm ít nhất hai fixture experiences để chứng minh việc đăng ký.
Có schema validation và tests. Không xây nội dung lớn.
Báo cáo và dừng.
```

## Sprint 3 --- Math Engine

``` text
Thực hiện Sprint 3.
Xây package @toan1/math-engine độc lập framework.
Bắt đầu với safe expression parsing, function sampling,
numeric utilities, validation và versioned serialization.
Đánh giá dependency, license, browser/Workers compatibility.
Tuyệt đối không eval/new Function.
Viết unit tests cho domain, invalid input, precision và edge cases.
Tài liệu hóa giới hạn toán học. Báo cáo và dừng.
```

## Sprint 4 --- Explore MVP

``` text
Thực hiện Sprint 4.
Xây Function Explorer, Tangent & Derivative và Vector Playground.
Dùng Math Engine và JSXGraph/SVG phù hợp.
Hỗ trợ touch, slider, reset, hướng dẫn ngắn và giải thích.
Kiểm thử tính đúng đắn của đồ thị và phép tính trong phạm vi hỗ trợ.
Không thêm 3D nếu không cần. Báo cáo và dừng.
```

## Sprint 5 --- Create Studio

``` text
Thực hiện Sprint 5.
Xây Graph Studio và Geometry Studio bản đầu.
Thêm cấu hình có schema version, serialize/deserialize,
URL share state an toàn, reset và undo nếu phù hợp.
Không thực thi code do người dùng nhập.
Kiểm thử trên mobile và desktop. Báo cáo và dừng.
```

## Sprint 6 --- Play

``` text
Thực hiện Sprint 6.
Xây Logic Puzzle, Geometry Challenge 2D và Daily Challenge.
Phaser chỉ tải ở game route; game có hướng dẫn, touch/keyboard,
feedback, điểm và trạng thái kết thúc.
Lưu tiến trình local; không yêu cầu tài khoản.
Kiểm thử game loop và responsive. Báo cáo và dừng.
```

## Sprint 7 --- Worker + D1

``` text
Thực hiện Sprint 7.
Xây Cloudflare Worker API modular monolith và D1 migrations
theo MASTER SPEC. Thêm challenge, attempts và feedback endpoints.
Có validation, rate limiting, payload limits, tests và local/preview setup.
Không tạo authentication trong sprint này.
Không chạy migration phá hủy trên production.
Báo cáo và dừng.
```

## Sprint 8 --- Learn + MDX

``` text
Thực hiện Sprint 8.
Hoàn thiện MDX pipeline, KaTeX, metadata SEO, sitemap
và một nhóm nội dung mẫu. Liên kết Learn với Explore.
Bảo đảm nội dung có thể crawl, công thức hiển thị đúng,
không cho phép arbitrary scripts trong MDX.
Báo cáo và dừng.
```

## Sprint 9 --- AI Math

``` text
Thực hiện Sprint 9.
Xây AI provider adapter phía Worker và Solve UI.
Hỗ trợ hint/steps/full, LaTeX output, timeout, quota,
rate limiting và xử lý provider errors.
API key chỉ dùng Worker secrets.
Tách AI-generated claims khỏi kết quả đã được engine xác minh.
Nếu không có compute verifier thì ghi rõ chưa xác minh.
Không xây OCR ảnh trong sprint này.
Báo cáo và dừng.
```

## Sprint 10 --- 3D + PWA + Optimization

``` text
Thực hiện Sprint 10.
Thêm một 3D Surface Explorer dùng Three.js lazy-loaded,
PWA baseline, performance audit và accessibility audit.
Có WebGL fallback, reduced-motion và cleanup tài nguyên GPU.
Đảm bảo các route 2D không tải Three.js.
Báo cáo kết quả đo và dừng.
```

## Sprint 11 --- Public Beta

``` text
Thực hiện Sprint 11.
QA toàn bộ experiences, mobile/desktop, SEO, privacy,
security headers, error monitoring và production checklist.
Kiểm tra backup/migration/rollback.
Không tự đổi DNS, không tự publish production.
Tạo báo cáo launch readiness với các lỗi P0/P1/P2.
Chờ chủ dự án phê duyệt.
```

------------------------------------------------------------------------

# 14. Checklist nghiệm thu sản phẩm

## Product

-   [ ] Người mới hiểu TOAN1 trong vài giây.
-   [ ] Có thể bắt đầu trải nghiệm mà không đăng nhập.
-   [ ] Năm trụ cột có vai trò rõ ràng.
-   [ ] Trải nghiệm có giá trị, không chỉ đẹp.
-   [ ] Có đường đi từ khám phá sang học sâu.

## UX

-   [ ] Mobile-first.
-   [ ] Touch interactions hoạt động.
-   [ ] Loading/error/empty states đầy đủ.
-   [ ] Reduced-motion.
-   [ ] Keyboard accessibility.
-   [ ] Không có nút giả.

## Math

-   [ ] Có test logic toán.
-   [ ] Ghi rõ phạm vi hỗ trợ.
-   [ ] Xử lý input không hợp lệ.
-   [ ] Có kiểm tra sai số số học.
-   [ ] AI không tự nhận đã xác minh.

## Engineering

-   [ ] Typecheck/lint/test/build pass.
-   [ ] Bundle được phân tách theo route.
-   [ ] Math Engine độc lập UI.
-   [ ] D1 migrations có version.
-   [ ] Secrets không ở client.
-   [ ] Có preview deployment.
-   [ ] Có rollback plan.

## Launch

-   [ ] Có ít nhất 5 experiences hoàn thiện.
-   [ ] Có nội dung giải thích crawl được.
-   [ ] Có privacy/contact pages.
-   [ ] Có SEO metadata và sitemap.
-   [ ] Có kiểm tra thiết bị thực.
-   [ ] Chủ dự án duyệt trước production.

------------------------------------------------------------------------

# 15. Quyết định cuối cùng và thứ tự ưu tiên

Thứ tự xây dựng được chốt:

1.  **Nền tảng và design system.**
2.  **Experience SDK.**
3.  **Math Engine.**
4.  **Explore MVP.**
5.  **Create Studio.**
6.  **Play 2D.**
7.  **Worker + D1.**
8.  **Learn + MDX.**
9.  **AI Math beta.**
10. **3D + PWA + tối ưu.**
11. **Public beta.**
12. **Account, OCR, community và nội dung mở rộng sau MVP.**

Không cố hoàn thành mọi tính năng trước khi ra mắt. Ra mắt một sản phẩm
nhỏ nhưng có 5 trải nghiệm thật xuất sắc tốt hơn một website có 50 mục
nhưng phần lớn chỉ là giao diện.

**Tiêu chuẩn thành công của TOAN1:** người dùng mở một trải nghiệm, lập
tức muốn tương tác, hiểu thêm một điều về Toán học và muốn khám phá trải
nghiệm tiếp theo.

------------------------------------------------------------------------

*End of TOAN1.COM MASTER SPECIFICATION v1.0*
