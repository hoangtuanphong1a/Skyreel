# Saltline (cliff-house-build) — phân tích

Nguồn: https://motionsites.ai/design/cliff-house-build (miễn phí). Có prompt gốc: [PROMPT.md](PROMPT.md). Bản dựng lại: [index.html](index.html) (chỉ mới kiểm cú pháp bằng `node --check`, **chưa mở trên trình duyệt**). Khung hình video xem trước: [frames.jpg](frames.jpg).

## Kỹ thuật

- **Một clip duy nhất** (MAGI-2, 1920×1080, 25 fps, 250 khung, 10 s):
  - Khung đầu: **bản phác thảo chì** villa đang dựng giàn giáo trên vách đá.
  - 0–6 s: sương tan, giàn giáo lên, tường đá, mái, giàn giáo hạ, cửa sổ sáng đèn → villa hoàn thiện.
  - 6–10 s: camera lướt, villa trượt sang trái (~36% khung) và to ~30%, chừa chỗ bên phải cho chữ.
- Cuộn → thời gian clip, có **giảm chấn và giới hạn tốc độ** (tối đa 4 giây clip / giây thật) và **trộn hai khung kề nhau** để chậm vẫn mượt.
- Chữ A mờ đi giữa clip, chữ B hiện khi nhà hoàn thiện.
- Phần dưới: thống kê, gallery ghim lật 3D, 4 bước quy trình đổi ảnh bằng quét `clip-path` phải→trái.

## Cái đáng học cho video BĐS

- **Phác thảo → công trình thật trong một clip.** Đầu vào chỉ cần phối cảnh hoàn thiện: tạo ảnh phác thảo từ chính phối cảnh đó làm khung đầu, phối cảnh làm khung cuối.
- **Cuối clip cho camera dời công trình sang một bên** để chừa chỗ cho chữ / số liệu — bố cục sẵn cho thẻ thông tin.
- Hợp với video "từ ý tưởng đến hiện thực" của chủ đầu tư.
