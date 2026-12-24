# Quy trình làm video học từ project "skyreel" trên claude.ai

Nguồn: project Claude Code trên web tên "skyreel", thread "Làm video 3D giới thiệu skill BĐS" (23/12 đến 24/12/2026). Thread chạy trên cloud, nối vào máy qua kết nối máy; file kết quả đã nằm trong repo. Tài liệu này ghi lại các bước và những lời nhắc chỉnh sửa của anh, để làm nguyên liệu cho bộ skill làm video.

## 1. Các bước đã chạy

1. **Mổ xẻ video mẫu trước khi làm** bằng skill `rea-video`: tách khung hình, nghe lời đọc (Whisper), đo thông số. Kết quả ghi vào `research/hoc-he-dieu-hanh-3d/PHAN-TICH.md`.
   - Mẫu là quay màn hình web `os-visualized.vercel.app`, hình là SVG isometric (không phải 3D thật).
   - Lý do mẫu cuốn: mỗi khái niệm là một đồ vật; một sân khấu, máy quay đẩy tới thay vì cắt; trên hình luôn có thứ chuyển động.
2. **Đề xuất cách làm và chủ đề**, chưa dựng gì cho tới khi chọn.
3. **Bản thử không tiếng**: `engine/samples/vay-mua-nha/vay-mua-nha-v1.mp4` (dọc 1080x1920, 31 giây). Thêm kiểu `engine/styles/isometric`. Số liệu tính thật và nói rõ giả định (vay 2 tỷ, 20 năm, lãi 10%/năm).
4. **Video 90 giây có giọng, phụ đề, nhạc**: `engine/samples/skill-bds/skill-bds-v1.mp4`, 8 đoạn, không có cú cắt nào, máy quay đi theo một con đường nối các bệ. Học ý từ 2 video quay màn hình trong `docs/video/`: toà nhà mọc lên từ bãi đất, bay từ trên cao vào trong nhà. Hình tự vẽ.
5. **Đổi giọng theo nhận xét**: so 14 giọng, chọn giọng nam trẻ miền Bắc "Adam bựa" của VieNeu-TTS (Apache 2.0). Viết lại lời sôi nổi hơn, đọc liền một hơi mỗi đoạn, đổi nhạc nhanh hơn, canh lại hình theo giọng. Kiểm bằng cách cho máy nghe lại (sai 5/329 từ). Kết quả: `skill-bds-v2.mp4` (89,8 giây) và 5 giọng mẫu để chọn.
6. **Viết skill `skills/giong-doc/`** cho SkyReel (chưa chạy thử trên Windows, chưa commit).
7. **Đang chạy (24/12 9:17)**: dựng theo video mẫu "Skill auto làm âm thanh + video BĐS dinhvanmedia claude.mp4". Kế hoạch: phân tích mẫu, tìm dữ liệu bản đồ và ảnh vệ tinh dùng được, dựng cảnh 3D thành phố, toà nhà, nhãn, chữ, viết lời và đọc bằng giọng mới, xuất và lưu vào SkyReel.

## 2. Lời nhắc chỉnh sửa của anh (nguyên ý)

| Lúc | Anh nói | Bài học cho skill |
|---|---|---|
| 23/12 18:34 | Gửi video mẫu: "mình muốn làm video mô hình này" | Luôn phân tích mẫu trước, chưa dựng ngay |
| 23/12 19:34 | "nhìn cũng ổn đấy, muốn làm giọng đọc, trôi chảy liền mạch, mục tiêu video 90s chia sẻ về công cụ skill, vẫn dùng mô hình 3D như lúc nãy nhưng lĩnh vực bất động sản; trong skyreel phần research có frame, đọc mục video có video mình quay màn hình" | Video giới thiệu skill: 90 giây, liền mạch, đúng lĩnh vực BĐS; lấy cảm hứng từ research và video quay màn hình của anh |
| 23/12 20:03 | "chuyển cảnh, vật thể, bối cảnh tốt, nhưng giọng đọc chưa phù hợp; tham khảo ai-office có code tạo nhiều bản giọng" | Hình được duyệt thì giữ, chỉ sửa phần bị chê |
| 23/12 20:03 | "giọng đang dùng là giọng nữ đọc tiếng Việt bị ngắt quãng, lỗi khúc chuyển cảnh, không rõ tiếng" | Không ghép từng câu; đọc liền hơi; không để khoảng lặng ở chỗ chuyển cảnh |
| 23/12 20:03 | "muốn giọng của một người trẻ, năng động, có năng lượng, không thiếu năng lượng làm người xem mệt" | Mặc định giọng trẻ, nhịp nhanh, nhạc sôi nổi |
| 23/12 20:04 | "tìm skill giọng nói luôn" | Tìm skill có sẵn trước, không có mới tự viết |
| 24/12 9:17 | Gửi video mẫu mới: "hãy thử sức với video này" | Lặp lại quy trình: mổ xẻ mẫu, rồi dựng |

## 3. Quy tắc rút ra cho bộ skill video

- Phân tích video mẫu (hình, chữ, nhịp, tiếng) trước khi đề xuất; ghi phân tích vào `research/`.
- Làm bản thử không tiếng trước, duyệt hình rồi mới thêm giọng và nhạc.
- Liền mạch: một sân khấu, máy quay đi theo đường nối, hạn chế cắt cảnh.
- Hình tự vẽ hoặc dựng, không lấy tài sản của mẫu.
- Số liệu phải tính thật, nói rõ giả định; không để AI tự bịa số.
- Giọng: trẻ, năng động, đọc liền hơi từng đoạn; kiểm lại bằng nhận diện giọng nói; báo rõ giấy phép thương mại của giọng.
- Giữ phần anh đã khen, chỉ sửa phần bị chê.
- Mỗi lần giao: đường dẫn file, độ dài, khổ hình, điều chưa kiểm (chưa chạy trên Windows, chưa commit).

## 4. Chưa xác nhận

- Giấy phép thương mại của giọng Microsoft Edge (ai-office) và Supertonic 3.
- Skill `giong-doc` chưa chạy thử trên Windows.
- Theo ghi nhớ trước đó, anh chỉ duyệt hiệu ứng vệ tinh cho video BĐS; các bản isometric ở đây anh nhận xét "ổn" về hình nhưng chưa chốt dùng chính thức.
