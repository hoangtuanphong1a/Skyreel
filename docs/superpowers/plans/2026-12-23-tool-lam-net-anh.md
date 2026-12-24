# Tool làm nét ảnh: kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang `/cong-cu/lam-net` cho khách làm nét 1 ảnh bằng Real-ESRGAN trên server, trừ credit khi thành công, tải về PNG hoặc lưu bản nén vào Tệp.

**Architecture:** Module NestJS mới `tools` gọi `realesrgan-ncnn-vulkan` qua `spawn` trong thư mục tạm, xếp hàng 1 tiến trình, trừ credit có điều kiện sau khi engine chạy xong. Web gọi multipart, nhận PNG nhị phân, nén bằng canvas trước khi `addAsset`.

**Tech Stack:** NestJS 11, Prisma 7, Jest; Vite + React 19, Tailwind v4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-23-tool-lam-net-anh-design.md`

## Global Constraints

- Engine mặc định `<ENGINE_DIR>/bin/realesrgan/realesrgan-ncnn-vulkan(.exe)`, ghi đè bằng `REALESRGAN_BIN`. Model: `photo` → `realesrgan-x4plus`, `art` → `realesrgan-x4plus-anime`, luôn `-s 4`.
- Giá `CREDIT_UPSCALE` mặc định 1. File tối đa 10 MB, cạnh dài tối đa 2000 px, chỉ jpeg/png/webp. Quá thời gian 120 s.
- Credit không âm; engine lỗi thì không trừ. Sổ `CreditTx.reason = 'tool:upscale'`.
- Bản lưu Tệp: JPEG 0,9, cạnh dài ≤ 3840 px, phải ≤ 10 MB (hạ chất lượng từng bước 0,1 tới 0,5).
- `dict.ts` là CRLF, sửa bằng Python giữ `\r\n`. Không `<select>` gốc, không `—`/`–` trong chữ giao diện, không gạch dọc trước tiêu đề.
- Vitest chạy qua PowerShell. Không commit trước khi user soi.

## Review Focus

- Engine không có trên máy: `quote` trả `enabled: false`, POST trả 503, không trừ credit.
- Engine thoát mã khác 0 hoặc quá 120 s: trả lỗi, không trừ credit, thư mục tạm bị xoá.
- Ảnh hỏng hoặc không đo được kích thước (đuôi đúng nhưng nội dung sai): 400, không chạy engine.
- Số dư đủ lúc gửi nhưng hụt lúc tới lượt trong hàng đợi: 402, không chạy engine.
- Khách chưa có dự án nào: nút "Lưu vào Tệp" khoá kèm gợi ý tạo dự án.

---

### Task 1: Server module `tools` (service + controller)

**Files:**
- Create: `server/src/modules/tools/upscale.service.ts`, `server/src/modules/tools/tools.controller.ts`, `server/src/modules/tools/tools.module.ts`
- Create: `server/src/modules/tools/upscale.service.spec.ts`
- Modify: `server/src/app.module.ts` (import `ToolsModule`)

**Interfaces:**
- Produces: `GET /api/v1/tools/upscale/quote` → `{ enabled: boolean; cost: number; credits: number; maxBytes: number; maxSide: number }`. `POST /api/v1/tools/upscale` multipart `image` + `model` → body PNG nhị phân (`Content-Type: image/png`), lỗi là JSON envelope thường.
- `UpscaleService.quote(userId): Promise<Quote>`, `UpscaleService.run(userId, file: { buffer: Buffer; mimetype: string; size: number }, model: 'photo' | 'art'): Promise<Buffer>`.
- Đo kích thước ảnh bằng đọc header PNG/JPEG/WebP (hàm thuần `imageSize(buf): { w: number; h: number } | null`), không thêm thư viện. Chạy engine qua hàm tiêm được `runner(bin, args, timeoutMs): Promise<void>` để test thay thế.

- [ ] Viết test `upscale.service.spec.ts`: `imageSize` đọc đúng PNG/JPEG/WebP mẫu tạo trong test; `run` báo 400 với mimetype sai, file > 10 MB, cạnh > 2000, header hỏng; 402 khi thiếu credit; 503 khi không có engine; runner lỗi thì không gọi trừ credit; thành công thì gọi `updateMany` có `credits: { gte: cost }` và tạo `CreditTx` `{ delta: -1, reason: 'tool:upscale' }`; `updateMany` trả `count: 0` thì 402.
- [ ] Chạy `pnpm test -- tools` trong `server/`, thấy FAIL.
- [ ] Viết service, controller (`@UseGuards(JwtAuthGuard)`, `FileInterceptor('image', { limits: { fileSize: 10 MB } })`, POST dùng `@Res()` gửi buffer), module, nối vào `AppModule`.
- [ ] Chạy lại test và `pnpm exec tsc --noEmit`, thấy PASS.

### Task 2: Web API + nén ảnh

**Files:**
- Modify: `web/src/api/http.ts` (thêm `apiFormBlob<T>(path, form): Promise<Blob>`)
- Create: `web/src/api/tools.ts`, `web/src/lib/shrinkImage.ts`, `web/src/lib/shrinkImage.test.ts`

**Interfaces:**
- `upscaleQuote(): Promise<UpscaleQuote>`, `upscale(file: File, model: 'photo' | 'art'): Promise<Blob>`.
- `fitSize(w: number, h: number, maxSide: number): { w: number; h: number }` (thuần, test được) và `shrinkForLibrary(blob: Blob, name: string): Promise<File>` (canvas, JPEG ≤ 3840 px, ≤ 10 MB).

- [ ] Test `fitSize`: (8000, 4000, 3840) → (3840, 1920); (1000, 500, 3840) → giữ nguyên; (3000, 9000, 3840) → (1280, 3840).
- [ ] Viết code, chạy Vitest qua PowerShell, PASS.

### Task 3: Trang công cụ + route + nav + i18n

**Files:**
- Create: `web/src/pages/UpscalePage.tsx`, `web/src/pages/UpscalePage.test.tsx`
- Modify: `web/src/app/router.tsx` (route `/cong-cu/lam-net` trong AppLayout, có guard), `web/src/app/AppLayout.tsx` (mục nav `nav.tools`), `web/src/i18n/dict.ts` (khoá `nav.tools`, `tool.upscale.*`, vi + en)

**Interfaces:** dùng Task 2; `listProjects()` và `addAsset(projectId, file, 'khac')` sẵn có.

- [ ] Test trang: hiện giá "1 credit" và số dư từ quote; `enabled: false` thì nút khoá và hiện "Công cụ đang tạm tắt"; chọn ảnh rồi bấm làm nét gọi `upscale(file, 'photo')`, xong hiện nút "Tải về" và "Lưu vào Tệp"; không có dự án thì nút lưu khoá; lỗi API hiện thông báo kèm "chưa bị trừ credit".
- [ ] Viết trang: vùng chọn ảnh, Dropdown kiểu ảnh, dòng giá, nút làm nét, trạng thái chờ, thanh kéo so sánh trước/sau (tự làm bằng `clip-path`), kích thước cũ/mới, Tải về, Dropdown dự án + Lưu vào Tệp.
- [ ] Chạy toàn bộ Vitest + `tsc -b`, PASS.

### Task 4: Chạy thật

- [ ] Bật `pnpm db:local`, `pnpm start:dev`, web dev; đăng nhập tài khoản thử, làm nét ảnh Peninsula, kiểm tra số dư giảm 1 và có dòng `CreditTx`, tải về được, lưu vào Tệp thấy ảnh.
- [ ] Tắt các server đã bật (user muốn máy nhẹ). Ghi mục `docs/NHAT-KY.md`.
