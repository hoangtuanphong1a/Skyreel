# Fjordlund (villa-tour) — phân tích từ video xem trước

Nguồn: https://motionsites.ai/design/villa-tour (mẫu trả phí, **không lấy được prompt**). Phân tích dựa trên video xem trước 6,8 s, 722×406, chụp 9 mốc: [frames.jpg](frames.jpg). Mọi điều dưới đây là **suy ra từ hình**, chưa kiểm bằng code.

## Chuỗi cảnh

| Giây | Cảnh | Chuyển động |
|---|---|---|
| 0–0,9 | Toàn cảnh từ trên cao: làng nhà gỗ ven vịnh, núi phía sau. Khung kính "Choose your street", số căn còn trống (16 → 04) | Đứng yên; các nhà trên một con phố đổi sang màu cam khi chọn |
| 0,9–1,7 | Vẫn góc cao | Nhà trở lại màu tối, camera bắt đầu hạ |
| 1,7–2,5 | Ngang mặt đường, giữa phố | Hạ từ trên cao xuống mặt đất (một clip liền) |
| 2,5–4,2 | Đi bộ dọc phố tới nhà số 6, nhãn "No. 6 · On request" ghim trên nhà | Đẩy về phía trước, nút "Walk to House 6" |
| 4,2–5,1 | Cửa nhà | Xuyên qua cửa, motion blur |
| 5,1–6,8 | Phòng khách nhìn ra vịnh, nhãn "View the kitchen" | Dừng; giữ khung |

## Cái đáng học cho video BĐS

- **Mở đầu từ trên cao, chọn một căn, rồi bay xuống đúng căn đó.** Đây chính là kiểu MapTake: toàn khu → một lô → mặt đất → vào nhà. Thay ảnh làng bằng ảnh vệ tinh / phối cảnh tổng thể dự án.
- **Đánh dấu căn được chọn bằng màu** (tô cam các nhà) trước khi bay xuống — người xem biết đang đi đến đâu.
- **Số căn còn lại** hiện ngay trên cảnh tổng → số liệu bán hàng phủ bằng code.
- Bốn cảnh nối bằng chuyển động liên tục: trên cao → mặt đường → cửa → trong nhà. Chỗ xuyên cửa dùng nhoè để che.
