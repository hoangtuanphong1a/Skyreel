# Đối thủ: app tự edit + nhân bản video hàng loạt

Nguồn: bài đăng trong nhóm Facebook "Booking KOL & KOC TikToker Reviewer Việt Nam", xem ngày 2026-12-23. Bài quảng cáo một app (không nêu tên trong phần đã xem) cho người làm affiliate. Đã xem phần chữ và 6 ảnh chụp màn hình. **Chưa dùng thử app**: mọi thứ dưới đây là app *tự nói* hoặc *thấy trên ảnh*.

## App làm gì

Đầu vào là **video quay thật** (quay một lần, nhiều cảnh). App cắt, dựng và nhân bản ra nhiều video.

| Tính năng | Chi tiết thấy trên ảnh |
|---|---|
| Thời lượng | Tự động / 15s / 30s / 45s / 1 phút / 1 phút 30 / tự nhập |
| Nhân bản | 1–5 bản hoặc số khác. Mỗi bản dùng bộ cảnh khác nhau, không trùng hình. App đọc clip rồi báo đủ cho bao nhiêu bản |
| 8 kiểu dựng sẵn | Talking head basic, Talking head pastel, Review basic, Review pastel, Unboxing, Vlog, Storytelling, **Video AI** (giữ nguyên lời, chỉ cắt chỗ lặp, nối cảnh, thêm nhạc nền) |
| Kiểu riêng | Tải video mẫu lên, app phân tích rồi dựng video sau giống kiểu đó |
| Dựng song song | 3 video cùng lúc; bật/tắt "đọc hiểu lời" |
| Ghi yêu cầu | Ô chữ tự do: "chữ tên sản phẩm to ở cảnh đẹp nhất làm ảnh bìa", "voice x1.2", "cắt khoảng lặng kỹ hơn" |
| Cắt lỗi nói | Tự bỏ đoạn vấp, nói lại, khoảng lặng; mỗi đoạn bỏ có nút "Lấy lại" |
| Phụ đề | Tự chạy theo lời; kiểu: trắng viền đen, vàng viền đen, nền đen/trắng, hồng pastel, mint; chọn font, độ đậm, màu |
| Editor kiểu CapCut | Timeline nhiều lớp (video, lớp phủ, tiêu đề, chữ, đồ hoạ), bàn cắt, tốc độ từng cảnh x0.5–x3, sticker theo chủ đề, hiệu ứng (đóng băng cắt dán, polaroid, chữ chạy quanh người, giấy xé), bộ lọc màu, làm đẹp da, khung 9:16 / 1:1 / 16:9, chèn ảnh/video |
| Âm thanh | Âm lượng, tốc độ giọng, lọc tạp âm, nhạc nền theo chủ đề (vui tươi, êm chill…) |
| **Tự kiểm tra** | Bảng chấm tự động sau khi dựng (xem dưới) |

Ví dụ trên bảng tự kiểm tra: file gốc 267s → ra 52s, bỏ 13 đoạn nói lặp/vấp/chào, âm lượng -14.5 LUFS, Full HD 1080x1920. Các mục: lời rõ, cắt đoạn không có tiếng, tốc độ nói đều, không chữ ký cà nhắc, âm lượng chuẩn mạng xã hội, có tiêu đề hook từ giây đầu; mục "?" là chỗ cần người xem lại (chính tả phụ đề, chữ che mặt/sản phẩm).

App tự nhận: **không tự đẻ ra cảnh**. Quay ít cảnh mà đòi 5 bản thì báo không đủ. Không cần Claude Pro, có thì "đọc hiểu video tốt hơn".

## So với SkyReel

**Khác bài toán.** App này xử lý footage người quay (talking head, review sản phẩm cầm tay). SkyReel nhận **ảnh tĩnh** BĐS và phải *tạo ra* chuyển động. Đúng chỗ app này nói mình không làm được.

Gần nhất là ngách thứ hai của SkyReel (review sản phẩm). Với ngách đó, app này là đối thủ trực tiếp và đã đi xa.

## Đáng học cho SkyReel

1. **Bảng tự kiểm tra sau khi dựng.** Đo được bằng máy: thời lượng, LUFS, độ phân giải, có hook ở giây đầu, có khung lặp/khựng (luật 7 của skill). Mục máy không chắc thì đánh "?" cho người xem. Làm được ngay bằng ffmpeg.
2. **Nhân bản cho 3 nền tảng.** Một bộ ảnh dự án → nhiều bản khác thứ tự cảnh, khác hook, khác nhạc. Đăng TikTok/Reels/Shorts không trùng nhau. App báo trước "đủ ảnh cho bao nhiêu bản": SkyReel cũng nên làm vậy.
3. **Kiểu dựng có tên.** Thay cho prompt tự do, cho đối tác chọn kiểu: ví dụ "bay từ vệ tinh xuống", "tour mặt bằng", "ngày ↔ đêm" (5 kiểu đã có trong TONG-HOP.md).
4. **Ô yêu cầu bằng lời thường** bên cạnh các kiểu có sẵn.
5. **Âm lượng chuẩn -14 LUFS** cho mạng xã hội: đưa vào bước ghép cuối.
