# ADR 0001: Monorepo với pnpm Workspace và Modular Monolith

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-04

## Bối cảnh

TOAN1.COM bao gồm ứng dụng web (Astro + React), API backend (Cloudflare Workers), cùng các package lõi dùng chung (`@toan1/shared`, và về sau là `@toan1/math-engine`, `@toan1/visualization`, `@toan1/game-engine`, `@toan1/experience-sdk`). Cần một cấu trúc repository cho phép chia sẻ code type-safe, giữ ranh giới module rõ ràng mà không tạo chi phí vận hành microservices sớm.

## Quyết định

Sử dụng **pnpm workspace** (`apps/*`, `packages/*`) theo mô hình **modular monolith**:

- `apps/web`: Ứng dụng web Astro + React Islands.
- `apps/api`: Cloudflare Worker API.
- `packages/*`: Các thư viện nội bộ có ranh giới phụ thuộc rõ ràng, quản lý bằng `workspace:*`.

Không tách thành nhiều repository riêng và chưa dùng orchestrator phức tạp nếu workspace scripts của `pnpm` (`pnpm -r ...`) đã đáp ứng tốt trong giai đoạn đầu.

## Hệ quả

- **Tích cực:** Cài đặt nhanh, tiết kiệm dung lượng ổ đĩa, dễ chia sẻ TypeScript types giữa frontend/backend/engine, dễ chạy lint/typecheck/test/build đồng loạt qua `pnpm -r`.
- **Ràng buộc:** Mọi package phải tuân thủ ranh giới phụ thuộc (ví dụ UI không import trực tiếp tầng database; Math Engine không phụ thuộc UI framework hay Cloudflare runtime).
