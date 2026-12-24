# Hướng video mới: phân tích 2 bản quay màn hình (2026-12-23)

Nguồn: 2 bản quay màn hình của user trong `docs/video/` (bản sao `v1.mp4`, `v2.mp4` ở thư mục này, đã gitignore). Cả hai là mẫu trên motionsites.ai, là nội dung của người ta: **chỉ học cách làm, không dùng lại ảnh, video, tên hay bố cục y nguyên**.

| | v1 (9,9 s) | v2 (16,6 s) |
|---|---|---|
| Mẫu | "Construction Firm", thương hiệu giả Nordhaven | "Fjordlund", Real Estate |
| Chủ đề | Công trình mọc lên từ bãi đất trống | Đi từ trên cao vào tận trong nhà |

Cách phân tích: chạy `rea-video survey` để cắt cảnh. Video là quay màn hình trang web, nên bước `decompose` đầy đủ sẽ gắn nhãn "录屏" cho mọi khung. Vì vậy em chuyển sang rút khung bằng ffmpeg rồi tự xem (`f/v1_grow.jpg`, `f/v2_dive.jpg`, `f/v*_sheet.jpg`).

## User chốt sau khi xem video Peninsula

- **Giữ:** cảnh bay từ vệ tinh xuống.
- **Bỏ, không lặp lại lần nào nữa:** toàn bộ đoạn sau, gồm thẻ ảnh phối cảnh, mặt bằng + layout, tour phòng ô sáng, thẻ giá. Kiểu đó là slideshow.
- **Hướng muốn làm:** 2 video dưới đây.

## v1: công trình mọc lên (Nordhaven)

Trình tự, chỗ nào có số giây là đã xem khung:

1. Bãi đất ven sông, máy xúc đang đào, công nhân đổ đá vào thùng.
2. Khung sàn mọc lên, có cần cẩu (khoảng 2 s).
3. Kính phủ dần lên khung (khoảng 2,3 s).
4. Ra toà tháp hoàn chỉnh, đèn trong các tầng sáng ấm.
5. **Chữ "NORDHAVEN" lớn hiện ra phía sau toà tháp:** toà nhà che mất một phần chữ, tạo chiều sâu.
6. Camera bay sát mặt kính.
7. Hạ xuống phố lúc chiều tím: người đi bộ, xe chạy.
8. Chuyển sang nền trắng giấy: xe tải chở chữ thương hiệu đổ gạch, gạch bay lên xếp thành chữ "WHAT WE BUILD".
9. Chữ "NORDHAVEN" bằng đá trên bãi cát bị máy xúc phá, quay về cảnh 1 và lặp vòng.

**Cách làm (suy luận từ khung hình, chưa xác minh):**
- Ảnh AI làm các mốc: bãi đất, khung sàn, toà hoàn chỉnh. Các mốc chung góc máy, chung ánh sáng.
- Clip AI nội suy giữa hai mốc (kiểu first frame → last frame), nên công trình "lớn lên" liền mạch, không có vết cắt.
- Dựa vào đâu: ánh sáng và bố cục giữ y hệt qua các bước; kính phủ dần lên khung, kiểu biến đổi này đặc trưng của nội suy.
- Chữ sau toà nhà là ghép lớp: nền trời → chữ → toà nhà đã tách nền.
- Mức chắc: AI khoảng 80%. Cần xem nguồn gốc gốc mới chắc được.

## v2: từ trên cao vào tận trong nhà (Fjordlund)

Trình tự, xem dày 4 khung/giây ở `f/v2_dive.jpg`:

1. Toàn cảnh khu villa bên vịnh, núi tuyết phía sau. Chữ "Drop your pin", có thẻ thông tin căn: số 04, tên, giá, nút cam.
2. Người xem bấm vào một căn. **Camera lao từ trên cao xuống mặt đường** trong khoảng 1 giây, có nhoè chuyển động.
3. Lướt dọc con đường giữa các căn, trên vài căn có chấm số. Có nút "Walk to House 4".
4. Tiến tới mặt tiền căn nhà, rồi vào lối đi lát đá.
5. Cửa kính lớn mở, nhìn thấy phòng khách.
6. Vào trong phòng khách nhìn ra vịnh, có điểm bấm "View the kitchen".
7. Quay lại toàn cảnh, chọn căn khác (16, 02...).

**Cách làm (suy luận, chưa xác minh):**
- Một chuỗi clip AI nối nhau. Khung cuối của clip trước chính là khung đầu của clip sau: trên cao → mặt đường → mặt tiền → cửa → trong nhà.
- Mỗi lần người xem bấm lại phát tiếp một đoạn, nên cả hành trình là **một cú máy liền**, không có cảnh cắt.

## Điểm chung: thứ cần học

1. **Một cú máy liền:** chuyển cảnh bằng chuyển động camera (lao xuống, lướt, đẩy qua cửa), không dùng thẻ, mờ dần hay khung viền.
2. **Ít chữ, chữ to, chữ nằm trong không gian:** chữ sau toà nhà, chữ làm bằng gạch, bằng đá. Không dùng chip hay khối chữ đè lên ảnh.
3. **Có câu chuyện:**
   - v1: từ không có gì đến hoàn thiện, rồi tới cuộc sống quanh công trình.
   - v2: từ toàn khu đến căn của bạn, rồi vào bên trong nhà.
4. Màu và ánh sáng nhất quán suốt hành trình, giờ vàng hoặc ấm.

## Áp vào SkyReel (đề xuất, chưa làm)

Hành trình cho một căn hộ khách gửi ảnh:

| Đoạn | Nội dung | Nguồn | Chi phí |
|---|---|---|---|
| A | Vệ tinh bay xuống vị trí dự án | `engine/satellite.mjs`, đã có, giữ nguyên | Miễn phí |
| B | Từ bản đồ chuyển sang ảnh phối cảnh dự án đúng góc nhìn trên cao, tên dự án hiện sau toà nhà | Ghép lớp: tách nền toà nhà khỏi trời, đặt chữ ở giữa | Miễn phí, làm được bằng code (tách nền bằng rembg hoặc model tách nền chạy máy) |
| C | Camera lao từ phối cảnh xuống sảnh hoặc cổng, rồi vào trong căn: phòng khách, bếp, phòng ngủ | Clip AI first→last frame nối nhau, khung đầu và cuối là chính ảnh khách gửi | **Tốn credit** (Kling hiện còn 2 credit) |
| D | Kết: một khung tĩnh có giá và liên hệ | Chữ to nằm trong cảnh, không dùng thẻ | Miễn phí |

- Kiểu v1 (công trình mọc lên) hợp với dự án đang xây hoặc mở bán. Cần ảnh "bãi đất" và ảnh "hoàn thiện" cùng góc, có thể tạo AI từ ảnh phối cảnh. Đoạn này cũng tốn credit.
- Trước khi gọi bất kỳ lần tạo AI nào phải hỏi user và báo số credit.

## Câu hỏi còn mở

- Đoạn C: chấp nhận trả tiền cho clip AI (Kling, Veo...), hay muốn thử bản miễn phí trước? Bản miễn phí là camera trượt và zoom trên ảnh, có parallax tách lớp, nhưng sẽ không bay xuyên được như v2.
- Video dọc 9:16 hay ngang 16:9? Hai mẫu đều ngang, còn SkyReel đang làm 9:16.
