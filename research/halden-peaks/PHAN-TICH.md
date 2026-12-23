# Phân tích Alpine Tower Ride (Halden Peaks) — để làm video BĐS

Spike: dựng lại trang theo prompt của motionsites.ai/design/alpine-tower-ride, chạy thật, chụp từng mốc.
Chạy: `python -m http.server 8765` trong thư mục này, mở http://localhost:8765/. Ảnh chụp ở `shots/` (tên file = mốc thời gian, `t530` = giây 5,3).

## 1. Bản chất: không phải 3D, là "ảnh mốc + clip nối"

| Lớp | Là gì | Ai làm |
|---|---|---|
| 7 ảnh mốc (still) | 7 bối cảnh, cùng phong cách, 2688×1520 | AI tạo ảnh (Higgsfield) |
| 5 clip bay | Clip *c* **bắt đầu đúng ảnh c, kết thúc đúng ảnh c+1** (first-frame / last-frame) | AI ảnh→video (MAGI-2), mỗi clip 4,24 s, 106 frame |
| Dòng thời gian 10 s | Mọi lớp (ảnh, clip, chữ, nhãn) đều là hàm của thời gian *t* | Code |
| Chữ phủ | Số tầng, nhãn tiện ích, đồng hồ hoàng hôn, tiêu đề kết | Code |

Mối nối không lộ vì khung cuối clip trước **chính là** khung đầu clip sau. Trang web chỉ thêm: cuộn chuột → *t*.

## 2. Chuỗi cảnh (kịch bản camera)

| # | Cảnh | Chuyển sang cảnh sau bằng |
|---|---|---|
| 0 | Toàn cảnh tòa tháp lúc chạng vạng | Lao xuống qua rặng thông, đẩy vào mái sảnh |
| 1 | Cổng vào, mái gỗ | Lướt qua cửa kính |
| 2 | Sảnh thông tầng | Ngửa lên, bay xuyên trần (motion blur che chỗ "phi lý") |
| 3 | Mặt tiền tầng 32, một căn hộ | Leo dọc mặt tiền, trời chuyển hoàng hôn |
| 4 | Penthouse tầng 48 lúc hoàng hôn | Vượt mép mái |
| 5 | Sân thượng, hồ vô cực | (không clip) — cross-fade |
| 6 | Tòa tháp ban đêm | Kết: tiêu đề + vệt sáng chạy dọc cạnh tòa |

Mẹo: cảnh "phi vật lý" (xuyên trần) được che bằng chuyển động nhanh + nhòe. Cảnh cuối không cần clip, chỉ cross-fade sang ảnh đêm.

## 3. Thứ chữ phủ làm (copy được sang video)

- **Đếm tầng nhảy số**: GROUND FLOOR → LEVEL 01…36 → lùi về 32 (cảm giác "vượt quá rồi dừng") → 48.
- **Nhãn tiện ích ghim vào điểm trong ảnh** (u, v): chỉ hiện khi cảnh đứng yên, bật kiểu "pop" có thân + chấm.
- **Thanh độ cao** bên phải: tên khu đang ở (ARRIVAL, LOUNGE, FACADE…).
- **Thông số** xuất hiện đúng lúc: 245 m², 3 phòng ngủ.
- **Đồng hồ hoàng hôn** 16:00 → 20:30 chạy theo cảnh trời đổi màu.
- **Kết**: tiêu đề hiện từ nhòe, nút CTA, vệt sáng mọc dọc tòa nhà.

## 4. Lỗi/nhược điểm thấy được khi chạy (đã kiểm bằng ảnh chụp)

- **Tòa nhà không nhất quán**: ảnh mở đầu (`t00`) và ảnh kết (`t1000`) là hai tòa khác nhau (số tầng, hình khối). Chữ nói "48 tầng" nhưng tòa trong ảnh chỉ ~15 tầng. → Bài học số 1 cho BĐS: **phải khoá hình dáng tòa nhà** (ảnh tham chiếu cố định cho mọi lần tạo).
- **Frame giữa clip mờ/nhòe** (`t530`) — chấp nhận được khi chạy nhanh, nhưng không dùng làm ảnh tĩnh được.
- Clip 16:9; video dọc 9:16 phải **tạo ảnh và clip dọc từ đầu**, không cắt.

## 5. Chuyển sang video (khác web ở đâu)

| Web (prompt gốc) | Video |
|---|---|
| Cuộn → *t*, có độ trễ mềm | *t* chạy đều theo thời gian thực, 30–45 s |
| Giải mã clip trong trình duyệt, cache frame | Nối clip bằng ffmpeg / Remotion / HyperFrames |
| Chữ phủ bằng DOM + CSS | Cùng logic, render thành frame (Remotion/HTML → video) |
| 16:9 | 9:16 (TikTok/Reels/Shorts), sau này 16:9 cho YouTube |

Kéo dài từ 10 s → 30–45 s: thêm cảnh mở đầu kiểu MapTake (vệ tinh zoom xuống khu đất), giữ mỗi cảnh lâu hơn để nhãn kịp đọc, thêm giọng đọc + nhạc.

## 6. Quy trình suy ra (khung cho bộ skill sau này)

1. **Brief dự án** → danh sách cảnh (kịch bản camera như bảng §2).
2. **Ảnh tham chiếu khoá hình dáng tòa nhà** (từ phối cảnh chủ đầu tư, hoặc AI tạo 1 lần rồi dùng lại).
3. **Tạo N ảnh mốc** cùng phong cách, cùng tòa nhà, đúng khung hình (9:16).
4. **Tạo N−1 clip first→last frame** nối các ảnh mốc (Kling có MCP sẵn; tốn tiền mỗi lần — chốt kịch bản trước).
5. **Ghép + phủ chữ** (số tầng, nhãn, thông số, CTA) + giọng đọc + nhạc.
6. Xuất 9:16, chừa vùng an toàn trên/dưới cho UI TikTok/Reels.

## 7. Đo độ mượt (chạy thật, 2026-12-22)

Đo mức thay đổi giữa hai khung liên tiếp (ffmpeg YDIF), trung bình mỗi 8 khung. Số này gần đúng cho tốc độ camera, vì độ chi tiết và ánh sáng cũng ảnh hưởng.

| Clip | Đầu clip | Đỉnh | Khoảng 9 khung cuối |
|---|---|---|---|
| 0 Toà nhà → cổng | 7,9 | 21,0 | 1,4 rồi 0,0 |
| 1 Cổng → sảnh | 7,5 | 14,5 | 0,6 rồi 0,0 |
| 2 Sảnh → tầng 32 | 8,7 | 28,6 | 0,8 rồi 0,0 |
| 3 Tầng 32 → 48 | 9,0 | 9,1 | 0,9 rồi 0,0 |
| 4 Tầng 48 → mái | 13,7 | 13,7 | 0,4 rồi 0,0 |

Độ giống nhau giữa khung cuối clip trước và khung đầu clip sau (SSIM, 1 là y hệt): 0,927 · 0,935 · 0,958 · 0,958. Rất gần nhưng không trùng tuyệt đối.

**Kết luận:**
- Mọi clip đều dừng hẳn ở cuối, clip sau lại vào chuyển động ngay. Web giấu được vì chỗ đó là đoạn giữ cảnh để hiện chữ, và người xem tự cuộn với độ trễ mềm.
- Ghép thẳng 5 clip này thành video sẽ khựng 4 lần. Video phải cắt đuôi và cân tốc độ, hoặc tạo một cú máy nhiều ảnh mốc.
- Clip 2 (xuyên trần) nhanh nhất, đúng với mẹo dùng tốc độ để che chỗ phi lý.

## Ghi chú kỹ thuật spike

- Khác spec: font lấy từ Google Fonts thay vì base64; mã hoá JPEG ngay trong worker giải mã (spec dùng 3 worker riêng).
- Lỗi gặp và đã sửa: giữ `VideoFrame` chưa `close()` trong hàng đợi khi `decoder.flush()` → decoder phần cứng hết bộ đệm, treo ở ~95/106 frame. Sửa: xả frame song song (pump) với decode. Sau sửa: 5 clip giải mã xong trong ~8 s.
