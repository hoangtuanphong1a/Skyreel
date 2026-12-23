# Bakery Tour — phân tích

Nguồn: https://motionsites.ai/design/bakery-tour (miễn phí). Khung hình video xem trước (tiệm bánh "Maison Levain"): [frames.jpg](frames.jpg).

**Lưu ý:** nút "Copy Prompt" của trang này trả về prompt của một mẫu khác — showroom xe điện **"Volta Haus"**, cùng kỹ thuật nhà búp bê. [PROMPT.md](PROMPT.md) là prompt Volta Haus đó; video xem trước là tiệm bánh. Bản dựng lại [index.html](index.html) làm theo prompt Volta Haus (chỉ mới kiểm cú pháp bằng `node --check`, **chưa mở trên trình duyệt**).

## Chuỗi cảnh (video tiệm bánh, suy ra từ hình)

| Giây | Cảnh |
|---|---|
| 0–1,7 | Nhà búp bê nhìn nghiêng, bỏ mái, thấy mọi phòng. Nhãn tên từng phòng. Công tắc bật/tắt đèn, lò, đèn đường |
| 1,7–2,6 | Chọn "Counter" → camera hạ xuống mặt tiền tiệm |
| 2,6–4,4 | Đi vào quầy; bản đồ nhỏ góc phải cho biết đang đứng đâu |
| 4,4–5,3 | Chấm trên sản phẩm → thẻ giá "Croissant €3.20" |
| 5,3–7,0 | Đi sang "Window seat" |

## Kỹ thuật (từ prompt Volta Haus)

- **Ảnh mốc = các "trạm"** (nhìn từ trên, nhà búp bê 3/4, sân trước, từng phòng). 6 clip nối trạm *i* → *i+1*: khung đầu là trạm *i*, khung cuối là trạm *i+1*. **Chạy ngược clip = đi lùi.**
- Clip 0: nhìn thẳng từ trên mặt bằng → nghiêng xuống thành nhà búp bê. Clip 1: **mái đậy xuống như nắp hộp**, camera lao xuống mặt đường, trời chuyển chạng vạng.
- **Bảng tốc độ 17 điểm cho từng clip** để clip "không bao giờ đứng yên ở cuối" — đúng lỗi khựng đã đo ở Halden Peaks.
- **Clip AI lặp 1 khung mỗi giây** → phải bỏ các khung lặp (danh sách số khung cho từng clip), không thì đi bị giật.
- Ảnh phòng rộng hơn khung 16:9 → kéo nhìn trái/phải trong ảnh tĩnh.
- Đi nhiều trạm: đi qua từng phòng trên đường, thời gian `min(6.5, 2.1 × số trạm + 0.9)` s.

## Cái đáng học cho video BĐS

- **Căn hộ = nhà búp bê.** Từ mặt bằng căn hộ: nhìn từ trên → nghiêng thành mô hình 3D bỏ trần → hạ vào từng phòng. Đây là cách trình bày **mặt bằng căn hộ** rõ nhất.
- **Bản đồ nhỏ** góc màn hình + **chấm sản phẩm/nội thất** có thẻ thông tin.
- Hai luật kỹ thuật phải đưa vào skill: **cân lại tốc độ cuối clip** và **bỏ khung lặp**.
