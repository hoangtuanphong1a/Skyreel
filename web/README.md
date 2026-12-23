# SkyReel web

Web app làm video dọc từ bản đồ, ảnh và thẻ số liệu. Hiện chạy hoàn toàn trên trình duyệt (frontend trước): dữ liệu lưu IndexedDB, chưa có backend, chưa xuất được file video.

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # vitest
npm run build      # tsc -b + vite build
```

Đăng nhập bằng email bất kỳ (tài khoản lưu trong trình duyệt). Dự án demo: `/du-an/p_demo_aurora/sua`.

## Công nghệ

Vite, React 19, TypeScript strict, Tailwind v4, react-router, zustand, MapLibre GL (ảnh vệ tinh Esri, độ cao Terrarium), terra-draw (tô khu đất), Turf, idb-keyval, Vitest + Testing Library. Dịch vụ bản đồ miễn phí: Nominatim (tìm địa chỉ, 1 lần/giây), Overpass (tiện ích), OSRM (đường đi, lỗi thì lùi về đường thẳng ước tính).

## Cấu trúc

| Thư mục | Chứa gì |
|---|---|
| `src/api/` | Dữ liệu: dự án, ảnh, gói, mẫu, người dùng, dịch vụ bản đồ |
| `src/app/` | Router, khung trang, phiên đăng nhập |
| `src/pages/` | Trang chủ, dự án, mẫu, tệp, tài khoản, bảng giá |
| `src/editor/` | Editor: thanh trên, bố cục, phím tắt, store, logic timeline và camera |
| `src/editor/timeline/` | Timeline: chương, cờ hạ cánh, 5 track, kéo/cắt clip |
| `src/editor/preview/` | Xem trước: MapLibre, ảnh, thẻ, HUD bay, tô khu đất |
| `src/editor/source/` | Cột trái: bản đồ, ảnh dự án, kiểu thẻ, âm thanh |
| `src/editor/inspector/` | Cột phải: thuộc tính theo thứ đang chọn |
| `src/i18n/` | Tiếng Việt (gốc) và tiếng Anh |
| `docs/use-cases.md` | Các tình huống dùng để kiểm tay |

## Quy ước

- Chữ hiển thị đi qua `useT()`; thêm key tiếng Việt thì phải có key tiếng Anh (TypeScript bắt).
- Không dùng `<select>` gốc, dùng `ui/Dropdown`. Không gạch dài trong chữ hiển thị.
- Màu: 5 màu xanh `#03045E #0077B6 #00B4D8 #90E0EF #CAF0F8` cộng xám, qua token trong `src/styles/tokens.css`.

Spec: [../docs/superpowers/specs/2026-12-23-web-app-design.md](../docs/superpowers/specs/2026-12-23-web-app-design.md). Kế hoạch: [../docs/superpowers/plans/2026-12-23-web-app.md](../docs/superpowers/plans/2026-12-23-web-app.md).
