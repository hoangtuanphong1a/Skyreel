# Cắt ghép video trong editor Dự án (menu "Chỉnh sửa")

User chọn ngày 2026-12-30: menu trên header mở cửa sổ chỉnh sửa, cắt ghép được và xuất MP4 thật. Bản đầu làm thành một trang riêng là sai ý; user chốt bỏ trang đó và đưa vào editor đã có ở `/du-an/:id/sua`.

## Mục tiêu

- Trong editor đã có: tải video lên hoặc lấy video SkyReel đã làm, cắt, tách, xoá, đổi thứ tự, đổi tốc độ và âm lượng, thêm ảnh, chữ, nhạc, giọng đọc, xuất MP4.
- Đóng tab mở lại vẫn còn dự án và tệp đã tải lên (lưu trong trình duyệt của máy đó).

## Không làm lần này

Xuất cảnh bản đồ, 4K, chuyển cảnh, hiệu ứng, phụ đề tự động. Thư viện nhạc và giọng mẫu vẫn chỉ là nhãn, chưa có tiếng.

## Cách làm đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| Đưa vào editor Dự án, xuất bằng ffmpeg trên máy chủ (chọn) | Dùng lại dòng thời gian, hoàn tác, thẻ chữ; nhận nhiều loại video | Phải tải tệp lên máy chủ khi xuất; cảnh bản đồ chưa xuất được |
| Trang cắt ghép riêng (đã làm rồi bỏ) | Đơn giản | Hai editor làm cùng một việc, user không cần |
| Xuất trong trình duyệt bằng WebCodecs | Không tải lên | Phải tự đọc mp4 hoặc cài thư viện, phụ thuộc trình duyệt |

## Cấu trúc

- `/chinh-sua` (`web/src/pages/OpenEditorPage.tsx`) không có giao diện riêng: mở dự án sửa gần nhất, chưa có thì tạo. `?video=<mã>` đưa video đã làm vào editor, `?tu=<mã>` quay lại dự án đã xuất ra video đó.
- Cảnh `kind: 'video'` nằm cùng track V1 với cảnh bản đồ và cảnh ảnh. Tệp lưu ở `web/src/api/media.ts` (IndexedDB), video SkyReel chỉ lưu mã.
- `web/src/editor/export/`: `build.ts` đổi dự án thành lệnh dựng, `card.ts` vẽ thẻ chữ thành PNG nên máy chủ không cần phông chữ, `exportProject.ts` gửi đi.
- Máy chủ: `POST /video-jobs/cat-ghep` (multipart: `edit` là JSON, `files` là video, ảnh, nhạc, PNG chữ). Tạo VideoJob kiểu `cat-ghep`, có hàng đợi riêng để không phải chờ job bản đồ chạy lâu.

## Giới hạn

Tối đa 40 cảnh, 20 thẻ chữ, 10 đoạn âm thanh, 10 tệp tải lên, mỗi tệp 300 MB, thành phẩm dài tối đa 10 phút. Độ dài và độ nét theo gói như editor đã có.
