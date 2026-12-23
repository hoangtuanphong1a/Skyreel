# Pipeline agent làm video: kế hoạch

**Mục tiêu:** khách đăng nhập, gửi ảnh + yêu cầu, agent làm, khách nhận MP4. Chưa mở bán khi vòng này chưa chạy trọn.

**Vai trò:** nhóm SkyReel "dạy" các kiểu video (mẫu cảnh + luật). Khách chỉ nói yêu cầu; agent chọn kiểu, điền `spec.json`, renderer ra MP4.

## Ràng buộc

- Claude API đã nối nhưng **tắt**: `CLAUDE_AGENT_ENABLED=false` (server/.env). Khi tắt, không tạo client Anthropic, không gọi API. Không chạy thử phần Claude khi chưa được user cho phép.
- Key chỉ đọc từ biến môi trường `ANTHROPIC_API_KEY`, không log, không ghi ra file.
- Khi bật: trần token mỗi video + trần số video mỗi ngày.
- Media khách gửi lưu trên đĩa server (`server/storage/`, gitignore). Không deploy.

## Kiến trúc

```
web (trang chủ / trang job)
  │ POST /api/v1/video-jobs (multipart: ảnh + trường form)
  ▼
server: VideoJobsModule
  ├─ lưu ảnh → storage/jobs/<id>/input/
  ├─ Agent.plan(input) → spec.json
  │    ├─ RuleAgent (mặc định, miễn phí)
  │    └─ ClaudeAgent (chỉ khi CLAUDE_AGENT_ENABLED=true)
  ├─ hàng đợi 1 worker: chạy engine/render.mjs <spec> → output.mp4
  └─ GET /video-jobs/:id (trạng thái, %), GET /video-jobs/:id/video
engine/ (tách từ lab/peninsula)
  ├─ styles/can-ho/compose.html   đọc window.SPEC, seek(t)
  ├─ render.mjs                   spec → khung PNG → ffmpeg MP4, in tiến độ
  └─ satellite.mjs                bake vệ tinh nhanh (ảnh tĩnh độ phân giải cao + zoom bằng code)
```

## Spec kiểu "can-ho" (căn hộ)

```json
{
  "style": "can-ho", "fps": 30,
  "place": { "label": "Nại Hiên Đông, Sơn Trà, Đà Nẵng", "center": [108.227396, 16.090566], "note": "Cách sông Hàn khoảng 200 m" },
  "title": ["Peninsula", "Đà Nẵng"],
  "hero": { "img": "hero.jpg", "chip": "Căn P1-12B.07", "lines": ["Tầng 12B", "view sông Hàn"] },
  "plan": { "img": "layout.jpg", "headline": ["2 phòng ngủ", "72 m²"] },
  "rooms": [ { "name": "Bếp", "box": [0.05, 0.05, 0.2, 0.6], "img": "bep.jpg" } ],
  "price": { "code": "Mã căn P1-12B.07", "value": "4,3", "unit": "tỷ" },
  "specs": [ ["Loại căn", "2 phòng ngủ"], ["Diện tích", "72 m²"] ]
}
```

`box` tính theo tỉ lệ 0..1 của ảnh mặt bằng (không phụ thuộc kích thước ảnh). Cảnh nào thiếu dữ liệu thì bỏ qua, dòng thời gian tự co.

## Các bước

1. **Engine:** tách `lab/peninsula/compose.html` thành `engine/styles/can-ho/compose.html` đọc spec; `render.mjs` nhận `--spec --out`, in `progress N/M`. Kiểm: render lại Peninsula từ `spec.json` ra MP4 giống bản lab.
2. **Vệ tinh nhanh:** `satellite.mjs` chụp 3 ảnh tĩnh (zoom 12, 14.5, 17) một lần, compose zoom giữa chúng bằng CSS transform. Kiểm: dưới 1 phút thay vì khoảng 30 phút.
3. **Server VideoJobs:** Prisma model `VideoJob` (id, userId, status queued|running|done|failed, progress, input Json, spec Json, error, createdAt, updatedAt); upload ảnh (giới hạn loại + dung lượng); worker 1 job một lúc; chỉ chủ job xem được. Test service + controller.
4. **Agent:** interface `VideoAgent { plan(input): Promise<Spec> }`. `RuleAgent` ráp từ form (ảnh đã gắn vai trò: hero/layout/phòng). `ClaudeAgent` dùng `@anthropic-ai/sdk`, model `claude-opus-5-5`, structured output ra Spec; factory chỉ chọn khi cờ bật. Test: cờ tắt thì factory không bao giờ khởi tạo ClaudeAgent.
5. **Web:** trang chủ gửi job thật (form ảnh + vai trò ảnh + thông số + ghim bản đồ), trang job hiện từng bước thật (đọc ảnh, tìm vị trí, quay vệ tinh %, ghép cảnh %), xem + tải MP4.
6. **Ghi lại:** luật kiểu "can-ho" vào `skills/video-bds/SKILL.md`, nhật ký `docs/NHAT-KY.md`.

## Luồng khách (chốt 2026-12-23)

1. Khách upload ảnh + dán **prompt mẫu** (khuôn "Nhãn: giá trị", SkyReel soạn sẵn) → server đọc khuôn bằng code (miễn phí) → spec → render MP4.
2. Video mở trong editor (dự án = spec). Khách chọn:
   - **Tự sửa** bằng công cụ editor (đổi chữ, ảnh, thứ tự cảnh, khoanh phòng) → render lại. Không tốn credit.
   - **Nhờ agent sửa bằng lời** ("đổi giá thành 4,5 tỷ, bỏ cảnh bếp") → Claude sửa spec → render lại. **Trừ credit** theo token thật đã dùng.
3. Không tự đăng lên nền tảng nào (bỏ hẳn).

## Credit

- `Plan.credits`: số credit mỗi kỳ gói (admin chỉnh được). `User.credits`: số dư. Bảng `CreditTx` (userId, delta, reason, jobId, tokensIn, tokensOut, createdAt) làm sổ.
- Mỗi lần agent sửa: kiểm số dư trước (đủ mức tối thiểu mới gọi), gọi Claude, lấy `usage` thật, quy ra credit theo `CREDIT_PER_MTOK_IN/OUT` (env, admin chỉnh), trừ trong 1 transaction. Lỗi API thì không trừ.
- Mua/gia hạn gói thì cộng credit của gói.
- Khi `CLAUDE_AGENT_ENABLED=false`: nút "nhờ agent" hiện thông báo chưa mở, không trừ gì.

## Chưa làm trong đợt này

- Cắt tờ rơi tự động (cần vision, tức Claude): khách tải ảnh rời trước.
- Cảnh mặt bằng 3D Three.js: làm sau khi vòng 2D chạy.
- Đăng bài tự động.
