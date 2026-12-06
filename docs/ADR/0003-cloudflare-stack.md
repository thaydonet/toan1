# ADR 0003: Nền tảng Cloudflare (Workers, D1, R2, KV) với Preview-First

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-04

## Bối cảnh

TOAN1 là nền tảng miễn phí cho mọi người, cần chi phí vận hành thấp, độ trễ thấp tại Việt Nam và quốc tế, đồng thời dễ kiểm thử trên môi trường preview trước khi phát hành production.

## Quyết định

Triển khai trên hệ sinh thái **Cloudflare**:

- **Static web & assets:** Astro build tĩnh phục vụ qua Cloudflare Workers Static Assets (`apps/web/wrangler.toml`).
- **Backend API:** Cloudflare Workers modular monolith (`apps/api/wrangler.toml`).
- **Dữ liệu có cấu trúc / lưu trữ / cache (các sprint sau):** Cloudflare D1, R2, và KV (KV chỉ dùng cho cache/ephemeral data, không làm database giao dịch).
- **Quản lý môi trường:** Cấu hình `[env.preview]` được chuẩn bị sẵn; **không** tự động cấu hình DNS, custom domain production, hoặc lưu secrets/API keys trong repository. Secrets chỉ dùng qua Cloudflare Worker secrets.

## Hệ quả

- **Tích cực:** Chi phí tối ưu, cold start thấp, dễ preview từng PR/sprint độc lập.
- **Ràng buộc:** Không chạy tác vụ nặng/native binaries (Python, OCR, TexType) trực tiếp trong Workers; những tác vụ đó (nếu cần ở giai đoạn sau) sẽ tách sang dịch vụ riêng qua adapter.
