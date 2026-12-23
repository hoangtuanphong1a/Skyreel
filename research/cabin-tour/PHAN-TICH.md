# Deepfrost (cabin-tour) — phân tích từ video xem trước

Nguồn: https://motionsites.ai/design/cabin-tour (mẫu trả phí, **không lấy được prompt**). Phân tích dựa trên video xem trước 7 s, 722×406, chụp 9 mốc: [frames.jpg](frames.jpg). Mọi điều dưới đây là **suy ra từ hình**, chưa kiểm bằng code.

## Chuỗi cảnh

| Giây | Cảnh | Chuyển động |
|---|---|---|
| 0–0,9 | Cabin gỗ đen trên đồi tuyết cạnh vịnh, lúc chạng vạng. Chữ "DEEP frost" to dần sau nhà | Chữ phóng to; thẻ thông tin (vị trí, số khách, diện tích) hiện góc phải |
| 0,9–1,8 | Cabin | Chữ biến mất, camera tiến lại gần |
| 1,8–2,6 | Phòng khách | Xuyên qua vách kính vào trong |
| 2,6–3,5 | "The lounge" 40 m², lò sưởi, sofa | Dừng; thẻ mô tả phòng + nút "Walk to the bath / Go to the kitchen" |
| 3,5–5,3 | "The kitchen" | Đi bộ qua hành lang sang bếp |
| 5,3–7,0 | Quay lại lounge | Đi ngược về (clip chạy ngược) |

## Cái đáng học cho video BĐS

- **Chữ tên dự án đứng sau công trình** (nhà che một phần chữ) — tạo chiều sâu. Cần ảnh nhà đã tách nền.
- **Ngoài vào trong bằng một cú xuyên kính**, không cắt cảnh.
- **Mỗi phòng một thẻ**: tên phòng, diện tích, một câu mô tả. Đúng dạng "nhãn tiện ích" cho căn hộ mẫu.
- Đi lại giữa các phòng bằng clip nối, đi ngược bằng chạy ngược clip — cùng kỹ thuật với bakery-tour (xem prompt ở đó).
