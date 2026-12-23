# Nhật ký train skill

Mỗi ngày một mục, mới nhất ở trên. Mỗi mục: đã thử gì, kết quả (đã chạy thật hay chỉ là giả định), bài học, sửa skill chỗ nào.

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
