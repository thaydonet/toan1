# Hướng dẫn cài đặt Cloudflare D1, R2, Import file `.sql` và cấu hình `.env` cho TOAN1.COM

Tài liệu này hướng dẫn từng bước cách khởi tạo cơ sở dữ liệu **Cloudflare D1**, lưu trữ **Cloudflare R2**, vị trí và cách **import các file `.sql`**, cũng như cách lấy **API Token / Key Cloudflare** để cấu hình vào `.env`, `.dev.vars` và Cloudflare Worker Secrets.

---

## 1. Kiến trúc lưu trữ trên Cloudflare D1 & R2

### 1.1. Cloudflare D1 (SQLite phân tán) lưu gì?

Toàn bộ dữ liệu có cấu trúc của hệ thống thi, ngân hàng câu hỏi, kết quả và tài khoản được lưu trong Cloudflare D1 (binding mặc định là `DB` trong `apps/api/wrangler.toml`):

| Bảng D1                                                         | Dữ liệu lưu trữ                                                                                                                                                                                                          | Ghi chú                                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `users`                                                         | **Tài khoản học sinh, giáo viên, admin** (`email`, `full_name`, `password_hash` PBKDF2-SHA256, `role`, `student_class`, `is_active`)                                                                                     | Hỗ trợ đăng ký, phân quyền `student` / `teacher` / `admin`                        |
| `sessions`                                                      | **Phiên đăng nhập** (`user_id`, `token_hash` SHA-256, `expires_at`)                                                                                                                                                      | Phục vụ login / logout và xác thực `Bearer` token                                 |
| `exams`                                                         | **Đề thi tạo từ `/admin/`** (`slug`, `title`, `grade`, `source_type`, `questions_json`, cấu hình thời gian, số lượt, trộn câu/đáp án, mật khẩu đề, trạng thái `published`/`draft`)                                       | Hiển thị ở phần 2 của `/thi-toan/` và làm bài ở `/thi-toan/lam-bai/`              |
| `bank_questions`                                                | **Ngân hàng câu hỏi (Quiz Bank)** bổ sung từ `/admin/` (`grade`, `chapter`, `lesson`, `type`, nội dung, đáp án, lời giải, độ khó)                                                                                        | Dùng kết hợp cùng kho JSON có sẵn (`math1..5.json`, `math10..12.json`)            |
| `exam_attempts`                                                 | **Lượt làm bài & Kết quả thi của học sinh** (`exam_id`, `user_id`, tên/email/lớp, bản chụp đề `snapshot_questions_json`, `answers_json`, `score`, `total_points`, `percentage`, `grading_status`, `result_details_json`) | Lưu nháp tự động, kết quả trắc nghiệm/Đúng-Sai/TLN và điểm tự luận giáo viên chấm |
| `experiences`, `challenges`, `attempts`, `projects`, `feedback` | Dữ liệu thử thách hằng ngày, dự án chia sẻ studio và góp ý                                                                                                                                                               | Thuộc schema ban đầu (`0001_initial_schema.sql`)                                  |

### 1.2. Cloudflare R2 (Object Storage) lưu gì?

D1 chỉ phù hợp dữ liệu dạng text/JSON (giới hạn kích thước hàng SQLite), không nên lưu file nhị phân lớn. **Cloudflare R2** được dùng để lưu:

- Hình ảnh tách ra từ file Word `.docx`, ảnh đồ thị/hình vẽ TikZ `.svg` hoặc `.png` (thay thế hoặc song song với Cloudinary).
- File đề thi PDF/tài liệu đính kèm dung lượng lớn khi cần lưu trữ lâu dài.
- Bản sao lưu (`backup.sql`) xuất ra từ D1.

---

## 2. File `.sql` nằm ở đâu?

Tất cả các file `.sql` của dự án nằm trong thư mục migrations của Worker API:

```text
apps/api/migrations/
├── 0001_initial_schema.sql        # Tạo bảng experiences, challenges, attempts, projects, feedback
├── 0002_seed_local_challenges.sql   # Dữ liệu mẫu ban đầu cho experiences & challenges
└── 0003_auth_exams_bank.sql         # Tạo bảng users, sessions, exams, exam_attempts, bank_questions
```

> **Lưu ý quan trọng:** Wrangler chạy migration theo thứ tự tên file (`0001` -> `0002` -> `0003`). Nếu bạn có file `.sql` riêng (ví dụ file dump dữ liệu câu hỏi cũ từ MySQL/Quizbank chuyển sang), bạn có thể import trực tiếp bằng `wrangler d1 execute` (xem mục 3.3 bên dưới) hoặc đặt thành `0004_seed_custom.sql` trong `apps/api/migrations/`.

---

## 3. Cài đặt Cloudflare D1 & Import file `.sql`

### Bước 3.1: Đăng nhập Cloudflare qua Wrangler CLI

Mở terminal tại thư mục gốc `d:\toan1` và đăng nhập tài khoản Cloudflare:

```powershell
pnpm --filter @toan1/api exec wrangler login
```

Trình duyệt sẽ mở trang xác nhận của Cloudflare — bấm **Allow** để cấp quyền cho Wrangler. Kiểm tra lại bằng:

```powershell
pnpm --filter @toan1/api exec wrangler whoami
```

### Bước 3.2: Tạo D1 Database trên Cloudflare

Chạy lệnh tạo database trên Cloudflare (ví dụ đặt tên `toan1-prod`):

```powershell
pnpm --filter @toan1/api exec wrangler d1 create toan1-prod
```

Wrangler sẽ trả về đoạn cấu hình có chứa `database_id`, dạng như sau:

```toml
[[d1_databases]]
binding = "DB"
database_name = "toan1-prod"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

Mở file `apps/api/wrangler.toml`:

- Giữ nguyên cấu hình local mặc định `toan1-local` (hoặc cập nhật phần `[env.preview]` / `[env.production]` với `database_id` thật vừa tạo ở trên, nhớ thêm `migrations_dir = "migrations"`).

Ví dụ thêm môi trường production vào `apps/api/wrangler.toml`:

```toml
[env.production]
name = "toan1-api"

[env.production.vars]
APP_ENV = "production"
ALLOWED_ORIGIN = "https://toan1.com"
ADMIN_EMAILS = "lvdoqt@gmail.com"

[[env.production.d1_databases]]
binding = "DB"
database_name = "toan1-prod"
database_id = "<DAN_DATABASE_ID_THẬT_VAO_DAY>"
migrations_dir = "migrations"
```

### Bước 3.3: Import file `.sql` vào D1 (3 cách)

#### Cách 1: Dùng `wrangler d1 migrations apply` (Khuyên dùng)

Áp dụng toàn bộ file trong `apps/api/migrations/` (bao gồm `0001`, `0002`, `0003`):

```powershell
# 1) Áp dụng cho D1 Local (lưu trong apps/api/.wrangler/state/v3/d1)
pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-local --local

# 2) Áp dụng cho D1 thật trên Cloudflare (Preview / Production)
pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-prod --env production --remote
```

#### Cách 2: Import một file `.sql` bất kỳ bằng `wrangler d1 execute`

Nếu bạn có file `.sql` riêng (ví dụ `quizbank-data.sql` chứa danh sách câu hỏi hoặc đề thi đã chuẩn hóa theo bảng `bank_questions` / `exams`), dùng cờ `--file`:

```powershell
# Import vào D1 Local
pnpm --filter @toan1/api exec wrangler d1 execute toan1-local --local --file=apps/api/migrations/0003_auth_exams_bank.sql

# Import vào D1 thật trên Cloudflare
pnpm --filter @toan1/api exec wrangler d1 execute toan1-prod --remote --file=duong-dan/toi-file.sql
```

> Lưu ý: Khi chạy `wrangler d1 execute --file=...` trực tiếp trên D1 thật, tránh đặt `BEGIN TRANSACTION` / `COMMIT` trong file `.sql` vì D1 tự bọc transaction ở cấp batch.

#### Cách 3: Import trực tiếp qua Cloudflare Dashboard (Giao diện Web)

1. Vào [Cloudflare Dashboard](https://dash.cloudflare.com/) -> chọn **Storage & Databases** -> **D1 SQL Database**.
2. Chọn database (`toan1-prod`).
3. Vào tab **Console**, dán nội dung từ `apps/api/migrations/0001_initial_schema.sql` rồi nhấn **Execute**; làm tương tự với `0003_auth_exams_bank.sql`.
4. Hoặc vào tab **Tables** để xem trực tiếp dữ liệu từng bảng (`users`, `exams`, `bank_questions`, `exam_attempts`).

### Bước 3.4: Kiểm tra bảng & dữ liệu sau khi import

```powershell
# Liệt kê tất cả các bảng trong D1 Local
pnpm --filter @toan1/api exec wrangler d1 execute toan1-local --local --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"

# Kiểm tra trên D1 Remote (thay toan1-prod bằng tên DB của bạn)
pnpm --filter @toan1/api exec wrangler d1 execute toan1-prod --remote --command "SELECT COUNT(*) AS total_users FROM users; SELECT COUNT(*) AS total_exams FROM exams; SELECT COUNT(*) AS total_bank FROM bank_questions; SELECT COUNT(*) AS total_attempts FROM exam_attempts;"
```

---

## 4. Cài đặt & cấu hình Cloudflare R2

### Bước 4.1: Kích hoạt R2 và tạo Bucket

1. Trên Cloudflare Dashboard, vào **Storage & Databases** -> **R2 Object Storage** (nếu lần đầu sử dụng, Cloudflare yêu cầu liên kết phương thức thanh toán — gói Free tier miễn phí **10 GB/tháng** lưu trữ và **10 triệu** lượt đọc Class B).
2. Tạo bucket bằng Wrangler CLI:

```powershell
pnpm --filter @toan1/api exec wrangler r2 bucket create toan1-assets
```

### Bước 4.2: Gắn R2 Binding vào Worker (`apps/api/wrangler.toml`)

Thêm block sau vào `apps/api/wrangler.toml` (cho local và/hoặc `[env.production]`):

```toml
[[r2_buckets]]
binding = "ASSETS_BUCKET"
bucket_name = "toan1-assets"

# Nếu dùng môi trường production riêng:
# [[env.production.r2_buckets]]
# binding = "ASSETS_BUCKET"
# bucket_name = "toan1-assets"
```

### Bước 4.3: Mở Public URL cho ảnh đề thi (tùy chọn)

1. Vào R2 Bucket `toan1-assets` -> tab **Settings**.
2. Ở mục **Public Access**:
   - **Custom Domains**: Gắn subdomain như `media.toan1.com` (khuyên dùng cho production, có CDN cache).
   - Hoặc **R2.dev subdomain**: Bật tạm cho môi trường test/dev (`https://pub-xxxx.r2.dev`).

---

## 5. Lấy các API Key / Token Cloudflare và cho vào `.env`

### 5.1. Cách lấy từng loại Key / ID từ Cloudflare

1. **Lấy `CLOUDFLARE_ACCOUNT_ID`:**
   - Vào Cloudflare Dashboard -> chọn tên miền (hoặc vào mục **Workers & Pages**) -> nhìn cột bên phải mục **Account ID** -> bấm **Copy**.
2. **Tạo `CLOUDFLARE_API_TOKEN` (dùng cho CI/CD hoặc chạy Wrangler không cần login trình duyệt):**
   - Vào **My Profile** (góc trên bên phải) -> **API Tokens** -> **Create Token** -> chọn **Create Custom Token**.
   - Đặt tên token (ví dụ `toan1-deploy-token`) và cấp quyền (**Permissions**):
     - `Account` -> `D1` -> `Edit`
     - `Account` -> `Workers R2 Storage` -> `Edit`
     - `Account` -> `Workers Scripts` -> `Edit`
     - `Account` -> `Cloudflare Pages` -> `Edit` (nếu deploy web qua Pages)
   - Bấm **Continue to summary** -> **Create Token** -> sao chép token (chỉ hiện 1 lần).
3. **Lấy R2 S3 API Keys (chỉ cần nếu upload R2 từ script Node.js bên ngoài Worker qua SDK S3):**
   - Vào **R2 Object Storage** -> bên phải chọn **Manage R2 API Tokens** -> **Create API token**.
   - Chọn quyền **Object Read & Write** áp dụng cho bucket `toan1-assets`.
   - Lưu lại:
     - **Access Key ID** -> `R2_ACCESS_KEY_ID`
     - **Secret Access Key** -> `R2_SECRET_ACCESS_KEY`
     - **Endpoint** (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`) -> `R2_ENDPOINT`
4. **Lấy Gemini `AI_API_KEY` (tùy chọn, dùng cho AI tạo đề / đọc PDF từ backend):**
   - Truy cập [Google AI Studio](https://aistudio.google.com/apikey) -> **Create API Key**.

### 5.2. Điền vào các file cấu hình môi trường

> **Nguyên tắc bảo mật bắt buộc:**
>
> - **KHÔNG BAO GIỜ** đặt API Token / Key bí mật vào biến có tiền tố `PUBLIC_` (vì Astro sẽ nhúng biến `PUBLIC_*` vào HTML/JS gửi xuống trình duyệt!).
> - **KHÔNG BAO GIỜ** commit file `.env` hoặc `.dev.vars` lên Git (đã có trong `.gitignore`).

#### A. File `.env` ở thư mục gốc `d:\toan1\.env` (cho Web Astro & CLI)

Sao chép `.env.example` thành `.env`:

```powershell
Copy-Item .env.example .env
```

Nội dung mẫu `d:\toan1\.env`:

```env
# --- Cấu hình Frontend Astro (công khai) ---
PUBLIC_SITE_URL=https://toan1.com
PUBLIC_APP_ENV=development
PUBLIC_API_BASE_URL=http://127.0.0.1:8787

# --- Cấu hình Cloudflare CLI / Script deploy (KHÔNG có tiền tố PUBLIC_) ---
CLOUDFLARE_ACCOUNT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
CLOUDFLARE_API_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# --- Cấu hình R2 S3 (tùy chọn nếu upload từ script ngoài Worker) ---
R2_BUCKET_NAME=toan1-assets
R2_ENDPOINT=https://xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
R2_SECRET_ACCESS_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
R2_PUBLIC_URL=https://media.toan1.com
```

> Khi deploy frontend (`apps/web`) lên Cloudflare, đặt `PUBLIC_API_BASE_URL=https://api.toan1.com` (hoặc URL `*.workers.dev` của Worker API) trong lúc chạy `pnpm --filter @toan1/web build`.

#### B. File `apps/api/.dev.vars` (Secrets cho Worker API khi chạy local)

Wrangler `dev` đọc biến bí mật của Worker từ file `apps/api/.dev.vars` (không đọc `.env` ở root). Tạo file `d:\toan1\apps\api\.dev.vars`:

```env
APP_ENV=development
ALLOWED_ORIGIN=http://localhost:4321
ADMIN_EMAILS=lvdoqt@gmail.com
AI_API_KEY=AIzaSy_dien_gemini_key_cua_ban_vao_day
AI_MODEL=gemini-2.5-flash
```

#### C. Đẩy Secrets lên Cloudflare Worker thật (Production / Preview)

Trên môi trường thật, không dùng `.dev.vars` mà đẩy secret trực tiếp vào Cloudflare bằng Wrangler:

```powershell
# Đặt Gemini API key cho Worker proxy (/api/v1/admin/ai/generate)
pnpm --filter @toan1/api exec wrangler secret put AI_API_KEY --env production
```

Các biến không nhạy cảm như `ALLOWED_ORIGIN`, `ADMIN_EMAILS` được khai báo sẵn trong `[vars]` hoặc `[env.production.vars]` của `apps/api/wrangler.toml`.

---

## 6. Quy trình chạy thử Local, Deploy & Backup D1

### 6.1. Chạy thử toàn bộ hệ thống ở Local

Mở 2 cửa sổ terminal tại `d:\toan1`:

```powershell
# Terminal 1: Khởi chạy Worker API + D1 Local tại http://127.0.0.1:8787
pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-local --local
pnpm dev:api

# Terminal 2: Khởi chạy Web Astro tại http://localhost:4321
pnpm dev
```

Kiểm tra nhanh luồng hoạt động:

1. Mở `http://localhost:4321/tai-khoan/` -> **Đăng ký** tài khoản đầu tiên (tự động nhận quyền `admin` vì bảng `users` đang trống, hoặc email nằm trong `ADMIN_EMAILS`).
2. Đăng ký thêm tài khoản **Học sinh** (`student`) và **Giáo viên** (`teacher`) để kiểm thử phân quyền.
3. Mở `http://localhost:4321/admin/` -> tạo đề từ Ngân hàng / JSON / LaTeX / Word / PDF / AI -> xuất bản lên D1.
4. Mở `http://localhost:4321/thi-toan/` -> chọn phần **Thi theo đề từ `/admin`** -> làm bài, nộp bài -> quay lại `/admin/` tab **Kết quả & Chấm thi** để xem điểm và chấm câu tự luận.

### 6.2. Deploy lên Cloudflare

```powershell
# 1) Áp dụng migration lên D1 Production
pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-prod --env production --remote

# 2) Deploy Worker API
pnpm --filter @toan1/api exec wrangler deploy --env production

# 3) Build & Deploy Web tĩnh lên Cloudflare Workers Assets
$env:PUBLIC_API_BASE_URL="https://api.toan1.com"
pnpm --filter @toan1/web build
pnpm --filter @toan1/web exec wrangler deploy
```

### 6.3. Deploy tự động từ GitHub qua Cloudflare Workers Builds

Repo đã cấu hình sẵn `wrangler` ở root `package.json` và file `wrangler.toml` tại thư mục gốc (`assets.directory = "./apps/web/dist"`):

1. **Worker Web (`toan1-web`):**
   - **Root directory:** để trống (root `/`)
   - **Build command:** `pnpm build` (hoặc `pnpm --filter @toan1/web build`)
   - **Deploy command:** `pnpm deploy:web` (hoặc `pnpm exec wrangler deploy` / `npx wrangler deploy`)
   - **Build environment variable:** `PUBLIC_API_BASE_URL=https://api.toan1.com` (URL Worker API thật của bạn)

2. **Worker API (`toan1-api`):**
   - **Root directory:** để trống (root `/`) hoặc `apps/api`
   - **Build command:** `pnpm --filter @toan1/api build` (nếu Root directory là `/`)
   - **Deploy command:** `pnpm deploy:api` (hoặc `npx wrangler deploy --config apps/api/wrangler.toml --env production`)

### 6.4. Backup & Khôi phục dữ liệu D1 định kỳ

```powershell
# Xuất toàn bộ dữ liệu D1 (users, exams, bank_questions, exam_attempts...) ra file .sql
pnpm --filter @toan1/api exec wrangler d1 export toan1-prod --remote --output=backup-d1.sql

# Khôi phục từ file backup (khi cần)
pnpm --filter @toan1/api exec wrangler d1 execute toan1-prod --remote --file=backup-d1.sql
```
