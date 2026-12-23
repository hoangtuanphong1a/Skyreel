# Kịch bản mẫu: chung cư 68 tầng, 100 căn

Tình huống giả định để train skill. Chưa tạo ảnh hay clip nào. Video dọc 9:16, khoảng 38 giây.

## Phải hỏi đối tác trước

- **100 căn trên 68 tầng** là khoảng 1,5 căn mỗi tầng. Đúng là căn siêu sang nguyên tầng, hay 100 căn chỉ là đợt mở bán? Câu trả lời đổi cả giọng video.
- Ảnh phối cảnh toàn toà, sảnh, căn mẫu, tiện ích: có những ảnh nào, có bản dọc không?
- Toạ độ hoặc địa chỉ khu đất, để làm cảnh vệ tinh.
- Diện tích, giá, pháp lý, tiện ích được phép công bố.
- Có chấp nhận đoạn bay do AI vẽ giữa hai ảnh không? Nếu có, dùng dòng chữ "Hình ảnh minh hoạ".

## Ảnh mốc

| Ảnh | Cảnh | Nguồn ưu tiên | Giờ trong ngày |
|---|---|---|---|
| V | Vệ tinh, khu đất nằm giữa khung | Ảnh vệ tinh thật | Ngày |
| 0 | Toàn toà 68 tầng, nhìn chếch từ trên cao | Phối cảnh khách | Chiều |
| 1 | Cổng và mái sảnh | Phối cảnh khách | Chiều |
| 2 | Sảnh thông tầng | Phối cảnh khách | Chiều |
| 3 | Mặt tiền tầng 32, thấy phòng khách qua kính | Khách, hoặc AI từ ảnh 0 | Cuối chiều |
| 4 | Căn hộ tầng cao, cửa kính nhìn ra thành phố | Ảnh căn mẫu | Hoàng hôn |
| 5 | Sân thượng, hồ bơi | Phối cảnh khách | Chạng vạng |
| 6 | Toàn toà ban đêm, cùng góc với ảnh 0 | AI đổi giờ từ chính ảnh 0 | Đêm |

Ảnh 6 làm từ ảnh 0 để đầu và cuối chắc chắn cùng một toà nhà. Mẫu Halden Peaks sai đúng chỗ này.

## Dòng thời gian

| Giây | Hình | Chữ phủ bằng code |
|---|---|---|
| 0–5 | V: zoom từ vệ tinh xuống khu đất | Tên khu vực, ghim vị trí, khoảng cách tới điểm chính |
| 5–8 | V → 0: hạ xuống, toà nhà hiện ra | Tên dự án |
| 8–12 | 0 → 1: lao xuống, đẩy vào mái sảnh | "68 tầng · 100 căn" |
| 12–16 | 1 → 2: lướt qua cửa kính vào sảnh | Nhãn: Lễ tân, Sảnh chờ |
| 16–21 | 2 → 3: ngửa lên, vọt qua trần ra mặt tiền | Đếm tầng 01 → 32 |
| 21–26 | 3 → 4: leo mặt tiền, trời ngả hoàng hôn | Đếm tầng 32 → 60, diện tích căn |
| 26–31 | 4 → 5: vượt mép mái, lộ hồ bơi | Đếm tới 68, nhãn tiện ích |
| 31–38 | 5 → 6: mờ dần sang toà nhà ban đêm | Câu chốt, số điện thoại, "Hình ảnh minh hoạ" |

Số tầng của căn hộ ở ảnh 4 (đang để 60) phải lấy theo căn thật.

## Prompt chuyển động

Phần chung, thêm vào cuối mọi prompt:

> One continuous unbroken camera move, no cuts. Constant speed from the first frame to the last, no slowing down at the end. The building's shape, floor count, facade and materials stay exactly as in the reference images. No text, no logos, no people morphing.

| Đoạn | Prompt |
|---|---|
| V → 0 | Aerial drone descends from directly above the site and tilts forward, revealing the full tower in late afternoon light. |
| 0 → 1 | Drone dives along the tower's facade toward the ground, levels out and pushes in under the entrance canopy. |
| 1 → 2 | Camera glides at eye level through the open glass doors into the double-height lobby. |
| 2 → 3 | Camera tilts up and accelerates upward with strong motion blur, passing the ceiling and emerging outside in front of a lit residence. |
| 3 → 4 | Camera rises along the facade floor by floor while daylight turns to sunset, then moves through the glass into the high-floor living room. |
| 4 → 5 | Camera moves out through the window, rises past the roof edge and reveals the rooftop pool and skyline at dusk. |
