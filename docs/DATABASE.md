# TOAN1.COM — Database Architecture & D1 Operations

Tài liệu thiết kế cơ sở dữ liệu Cloudflare D1 (Sprint 7 baseline), tuân thủ Mục 5 của [MASTER_SPEC.md](MASTER_SPEC.md).

---

## 1. Nguyên tắc lưu trữ

- **Nội dung tĩnh (bài học MDX, manifest gốc):** lưu trong Git.
- **Dữ liệu động cần truy vấn (Cloudflare D1):** `experiences` (metadata đồng bộ khi cần), `challenges`, `attempts` ẩn danh, `projects` chia sẻ, và `feedback`.
- **Không lưu nhị phân lớn trong D1** (dùng R2 cho tài nguyên lớn ở giai đoạn sau).
- **Chưa triển khai bảng tài khoản (`users`, `user_progress`)** trong MVP.

## 2. Schema v1 (`apps/api/migrations/0001_initial_schema.sql`)

| Bảng          | Mục đích                                                | Khóa / Index chính                                                             |
| ------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `experiences` | Metadata trải nghiệm phục vụ truy vấn API               | `id` PK, `slug` UNIQUE, `idx_experiences_type_status(type, status)`            |
| `challenges`  | Thử thách toán theo ngày / chủ đề + đáp án              | `id` PK, `slug` UNIQUE, `idx_challenges_publish(status, publish_at)`           |
| `attempts`    | Lượt trả lời ẩn danh gắn với challenge                  | `id` PK, FK `challenge_id`, `idx_attempts_challenge(challenge_id, created_at)` |
| `projects`    | Cấu hình studio chia sẻ (`private`/`unlisted`/`public`) | `id` PK, `slug` UNIQUE, `idx_projects_visibility(visibility, updated_at)`      |
| `feedback`    | Góp ý của người dùng theo trải nghiệm                   | `id` PK, FK `experience_id`                                                    |

## 3. Lệnh Migration Local & Preview

```bash
# Áp dụng migrations lên D1 local (SQLite trong .wrangler)
pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-local --local

# Kiểm tra dữ liệu local
pnpm --filter @toan1/api exec wrangler d1 execute toan1-local --local --command "SELECT id, slug, status FROM challenges;"

# Khi triển khai môi trường preview (sau khi cấu hình preview database_id):
# pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-preview --env preview --remote
```

## 4. Quy trình Rollback (Mức vận hành)

1. **Nguyên tắc forward-only:** Không chạy `DROP TABLE` tự động trên môi trường có dữ liệu; mọi sửa đổi schema thực hiện bằng file migration mới (`000N_*.sql`) mang tính bổ sung hoặc chuyển đổi an toàn.
2. **Backup trước migration preview/production:** Xuất snapshot D1 trước khi chạy migration (`wrangler d1 export <db-name> --remote --output=backup.sql`).
3. **Rollback ứng dụng:** Nếu phiên bản Worker API mới gặp lỗi sau migration tương thích ngược, rollback Worker deployment về bản ổn định trước đó bằng Cloudflare dashboard/Wrangler (`wrangler rollback`) mà không làm mất dữ liệu đã ghi.
