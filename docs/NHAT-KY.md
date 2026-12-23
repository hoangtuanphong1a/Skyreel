# Nhật ký train skill

Mỗi ngày một mục, mới nhất ở trên. Mỗi mục: đã thử gì, kết quả (đã chạy thật hay chỉ là giả định), bài học, sửa skill chỗ nào.

## 2026-12-23 (tối): khoanh phòng, cửa sổ sửa video, sửa lỗi kẹt 20%

**Đã làm:**
- Khoanh phòng trên layout (`web/src/components/RoomBoxes.tsx`): khách kéo một ô quanh từng phòng, ô lưu theo tỉ lệ 0..1 vào `spec.rooms[].box`, bấm "Lưu và làm lại video" (PUT spec, không tốn credit).
- Cửa sổ sửa video `/video/:id/sua` (`web/src/pages/VideoEditorPage.tsx`), mở từ nút "Mở trong editor" trên trang video: danh sách cảnh bên trái (bấm thì video nhảy tới đầu cảnh, tính bằng `web/src/lib/videoScenes.ts`, khớp thời lượng trong compose), video 9:16 ở giữa, ô sửa chữ của cảnh bên phải (vệ tinh, phối cảnh, mặt bằng, tên phòng + khoanh phòng, giá + thông số).
- Lỗi tiến độ đứng 20% khi ghép cảnh: `prisma.videoJob.update()` trả PrismaPromise lười, `void this.set(...)` không gọi `.then()` nên lệnh không bao giờ xuống DB. Đổi `set()` thành async và thêm `tick()` bắt lỗi.

**Đã chạy thật:**
- Job Peninsula làm lại với 4 ô phòng: soi khung cảnh tour phòng, ô sáng đúng phòng khách, bếp, phòng ngủ, phòng tắm. Ảnh phòng bên dưới lệch nhãn do lúc test gửi ảnh sai thứ tự, engine không lỗi.
- Tái hiện lỗi 20% qua API (đứng 20% suốt 4 phút trong khi engine đã chụp 528 khung); sau khi sửa, phần trăm chạy 29, 33, 42, 46.
- Test web 167/167, test server video-jobs 21/21, tsc sạch. Cửa sổ sửa video chưa mở thử trên trình duyệt.

**Bài học:** với Prisma, đừng `void` một truy vấn; phải await hoặc gọi trong hàm async.

## 2026-12-23 (tiếp): cảnh vệ tinh nhanh, hết răng cưa

**Đã làm:** `engine/satellite.mjs` chụp ảnh vệ tinh tĩnh theo từng mức zoom nguyên (z10 đến z18) ở mật độ 2x (2160x3840). Cảnh vệ tinh trong `engine/styles/can-ho/compose.html` ghép các ảnh này kiểu kim tự tháp trên canvas: mức thô làm nền, mức mịn hơn đặt giữa khung, mép làm mờ. Server tự chụp khi prompt có dòng "Toạ độ" (bước "Quay vệ tinh"), lỗi mạng thì bỏ cảnh vệ tinh, video vẫn làm tiếp. Prompt mẫu trên web có thêm dòng toạ độ (không bắt buộc).

**Đã chạy thật:**
- Chụp 9 mức zoom cho Peninsula Đà Nẵng mất 31 giây; bake cũ (180 khung MapLibre) mất khoảng 30 phút.
- Job thật qua API (khachhang, 7 ảnh + prompt có toạ độ): DONE sau khoảng 7 phút, MP4 24,3 giây, mở đầu bằng cảnh bay từ vệ tinh. Soi khung gốc lúc hạ cánh: mép đường mịn, không răng cưa.
- Test server 21/21, test web 159/159.

**Bài học:**
- Răng cưa ở video đầu có hai nguồn. Một là MapLibre vẽ đúng 1080x1920 ở zoom lẻ. Hai là ảnh Esri ở z11 đến z13 (ven biển Việt Nam) có lớp phủ biển mép bậc thang, ngay trong tile chứ không do khâu ghép. Cách sửa: bỏ hẳn z11 đến z13 (`SAT_BAD_LEVELS`), giữ z10 làm nền.
- Đoạn zoom 11 đến 13 vì thế chỉ nét ở giữa, rìa mờ do z10 bị phóng lên. Lúc bay nhanh thì khó thấy, nhưng nếu khách chê thì phải tìm nguồn ảnh khác cho các mức này.

**Chưa kiểm:** vị trí trong đất liền (không có biển) xem z11 đến z13 có sạch không, để khỏi bỏ mức thừa; ô sáng khoanh phòng chưa chạy với agent rule (không có box).

## 2026-12-23 (tiếp): web app xong đợt editor (Task 9 đến 14)

**Đã làm:** editor trong `web/` theo kế hoạch [2026-12-23-web-app.md](superpowers/plans/2026-12-23-web-app.md): khung editor và bố cục co giãn (Task 9), timeline 5 track với chương và cờ hạ cánh (10), xem trước MapLibre + HUD bay + thẻ (11), cột Nguồn: bản đồ, ảnh, kiểu thẻ, âm thanh, tô khu đất bằng terra-draw (12), bảng Thuộc tính theo ngữ cảnh (13), tài liệu (14). Mọi chữ có tiếng Việt và tiếng Anh.

**Đã chạy thật:**
- `npm test` 27 file / 138 test pass, `npm run build` không lỗi.
- Trên trình duyệt (1536x695 và 1920x1080): tìm "sân bay Long Thành" ra kết quả thật từ Nominatim; đo đường qua OSRM ra 22 phút, tuyến vẽ trên bản đồ; tô khu đất 4 góc, Enter lưu thành clip V2; bảng Thuộc tính cho thẻ chữ, cảnh bản đồ, hạ cánh, clip ảnh, khu đất, nhạc; phát video theo thời gian thật; hiệu ứng mây lúc hạ cánh.

**Chưa kiểm:** kéo ảnh thật từ thư viện vào track V1 (chỉ có test logic); tiện ích quanh vị trí demo 2 km trả 0 kết quả, chưa thử chỗ khác; tắt mạng thật để xem báo lỗi; nghe thử âm thanh (chưa có file nhạc); xuất video (chỉ báo đang hoàn thiện).

**Bài học:**
- Lần chạy test đầu tiên sau khi thêm thư viện mới hay lỗi "Invalid Chai property" hàng loạt; chạy lại thì pass. Chưa rõ nguyên nhân, nghi do Vite tối ưu lại deps.
- MapLibre trong Vite dev phải chỉ rõ worker (`setWorkerUrl`), và không gắn class định vị thẳng lên div của map vì CSS `.maplibregl-map` đè `position`.

**Tiếp theo (user, 2026-12-23):** hoàn thành web rồi dành thời gian còn lại làm video.

## 2026-12-23 — Ngày 2: gom 6 mẫu motionsites

**Đã làm:** gom 6 mẫu BĐS của motionsites vào `research/`, tổng hợp ở [research/TONG-HOP.md](../research/TONG-HOP.md).

- 3 mẫu miễn phí có prompt + bản dựng lại (cliff-house-build, lumen-roof-hero, bakery-tour). Bản dựng lại **chỉ kiểm cú pháp, chưa chạy trên trình duyệt**.
- 3 mẫu trả phí (villa-tour, cabin-tour, construction-firm): chỉ phân tích từ video xem trước, suy ra từ hình.

**Bài học → skill (v0.2):** thêm 2 luật lấy từ prompt bakery-tour — bảng tốc độ 17 điểm mỗi clip (bổ sung luật 2), bỏ khung lặp 1 khung/giây (luật 7). Hai luật này đọc từ prompt, **chưa tự đo trên clip của mình**.

**Định hướng (user, 2026-12-23):** việc chính là làm ra video hiệu quả; skill là việc đi kèm, ghi lại từ video thật đã làm.

## 2026-12-22 — Ngày 1: mổ xẻ mẫu Halden Peaks

**Đã thử (chạy thật):** dựng lại trang motionsites "Alpine Tower Ride" theo prompt gốc, chạy trên trình duyệt, chụp 8 mốc thời gian. Chi tiết: [research/halden-peaks/PHAN-TICH.md](../research/halden-peaks/PHAN-TICH.md).

**Kết quả:**
- Hiệu ứng "camera bay" = 7 ảnh mốc + 5 clip AI, clip *c* bắt đầu đúng ảnh *c*, kết thúc đúng ảnh *c+1*. Không phải 3D.
- Phần cuộn chỉ là điều khiển; bản chất là dòng thời gian 10 s → làm video được.
- Lỗi của mẫu: toà nhà cảnh đầu và cảnh cuối là hai toà khác nhau; chữ ghi 48 tầng, ảnh chỉ ~15 tầng.

**Bài học → skill:**
1. Phải khoá hình dáng công trình bằng ảnh tham chiếu cố định cho mọi lần tạo.
2. Số liệu phủ bằng code, không để AI vẽ.
3. Đoạn chuyển cảnh "vô lý" (xuyên trần) che bằng chuyển động nhanh + nhoè.

**Công cụ (đã kiểm tra, không tốn credit):** Kling MCP có `image_to_video` với `first_image` + `tail_image`; bản v4.5 preview ra 9:16, tới 45 s; bản v4.0 nhận tới 10 keyframe. Tài khoản: gói thường, 2 credit.

**Đo thêm (chạy thật):** tốc độ từng khung của 5 clip gốc. Clip nào cũng dừng hẳn ở khoảng 9 khung cuối, nên ghép thẳng thành video sẽ khựng. Số liệu ở PHAN-TICH.md mục 7.

**Sửa skill (v0.1):** thêm "Luật chuyển cảnh mượt", luật không vẽ nhà/người bằng code, hai cách tạo clip bằng Kling, kịch bản mẫu chung cư 68 tầng. Kịch bản và prompt mới là giả định, chưa tạo clip nào.

**Còn mở:** khách có chấp nhận đoạn bay AI tự vẽ không; nạp credit hay tìm công cụ khác.
