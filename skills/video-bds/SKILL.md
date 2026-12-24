---
name: video-bds
description: Biến ảnh dự án bất động sản do khách gửi thành video dọc 9:16 có camera bay liền mạch giữa các cảnh, phủ số liệu dự án, cho TikTok / Facebook Reels / YouTube Shorts. Dùng khi được giao làm video quảng bá, review dự án BĐS từ ảnh.
---

# Video BĐS từ ảnh dự án

> Bản nháp v0.2 (2026-12-23). Chưa chạy trọn quy trình lần nào. Mỗi lần dùng, ghi kết quả vào `docs/NHAT-KY.md` rồi sửa file này.

## Nguyên tắc

1. **Ảnh khách là gốc.** Không vẽ lại công trình. AI chỉ làm ảnh chuyển động và (nếu khách chịu) vẽ đoạn nối giữa hai ảnh.
2. **Khoá hình dáng công trình.** Mọi lần tạo ảnh/clip đều kèm cùng bộ ảnh tham chiếu. Kiểm cảnh đầu và cảnh cuối có cùng một toà nhà.
3. **Số liệu phủ bằng code**, không bao giờ để AI vẽ chữ hay số.
4. **Tạo đúng khung hình từ đầu** (9:16 cho Reels/Shorts/TikTok). Không cắt từ ngang.
5. **Chốt kịch bản trước khi tạo.** Mỗi lần tạo ảnh/clip đều tốn tiền; không tạo thử lung tung.

6. **Không vẽ nhà hay người bằng code.** Nhà ghép từ khối hình học trông giả. Hình phải là ảnh thật, phối cảnh hoặc clip AI. Code chỉ để ghép clip và phủ chữ. **Ngoại lệ (user duyệt 2026-12-24):** video bản đồ 3D (`skills/ban-do-3d`) được dựng nhà bằng code; có phối cảnh thật của chủ đầu tư thì vẫn ưu tiên dùng.

## Luật chuyển cảnh mượt

1. **Khung cuối clip trước là khung đầu clip sau.** Dùng cùng một file ảnh cho cả hai.
2. **Không để camera dừng ở mối nối.** Clip khung đầu/cuối thường tự chậm về 0 ở cuối. Đo tốc độ, cắt phần gần như đứng yên (mẫu Halden Peaks: khoảng 9 khung cuối), rồi chỉnh tốc độ cho hai bên mối nối gần bằng nhau. Cách của mẫu bakery-tour: mỗi clip một **bảng tốc độ 17 điểm** (tiến độ đoạn bay → vị trí khung trong clip, nội suy tuyến tính) để tốc độ đều từ đầu đến cuối clip.
3. **Giữ hướng bay qua mối nối.** Clip trước đang bay lên thì clip sau mở đầu cũng bay lên.
4. **Đoạn phi lý thì bay nhanh nhất.** Xuyên trần, xuyên kính: tốc độ cao và nhoè để che.
5. **Ánh sáng đi một chiều:** ngày, chiều, hoàng hôn, đêm. Không nhảy ngược.
6. **Chữ chỉ hiện khi camera chậm.** Muốn đọc nhãn thì chủ động cho chậm giữa cảnh, không chậm ở mối nối.
7. **Bỏ khung lặp.** Clip AI hay lặp lại 1 khung mỗi giây (mẫu bakery-tour: khung 24, 49, 74, 99, 129 ở clip 25 fps). Giữ lại thì chuyển động giật mỗi giây. Tìm bằng lệnh đo dưới đây: một khung lẻ có YDIF ≈ 0 nằm giữa các khung đang chuyển động là khung lặp → bỏ khỏi chuỗi trước khi ghép.

Đo tốc độ từng khung (YDIF gần 0 là đứng yên):

```bash
ffmpeg -v error -i clip.mp4 -vf "scale=320:-2,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=-" -f null -
```

## Đầu vào

- Ảnh dự án: toàn cảnh, cổng/sảnh, căn mẫu, tiện ích, view…
- Số liệu (nếu có): số tầng, số căn, diện tích, giá, danh sách tiện ích, vị trí.

## Quy trình

1. **Kiểm tài liệu.** Liệt kê ảnh theo loại cảnh; ghi cảnh nào thiếu.
2. **Kịch bản camera.** Sắp thứ tự cảnh (ví dụ: vệ tinh → toàn cảnh → cổng → sảnh → leo mặt tiền → căn hộ tầng cao → tiện ích → cảnh kết). Với mỗi cặp cảnh liền nhau, viết một câu mô tả chuyển động camera.
3. **Ảnh mốc.** Ưu tiên ảnh khách. Cảnh thiếu: tạo bằng AI có ảnh tham chiếu, đưa khách duyệt.
4. **Clip nối.** Mỗi cặp ảnh mốc → một clip, khung đầu = ảnh trước, khung cuối = ảnh sau.
5. **Ghép + phủ.** Nối clip; phủ số tầng nhảy, nhãn tiện ích ghim vào điểm trong ảnh, thông số, CTA; thêm giọng đọc tiếng Việt và nhạc. Chừa vùng an toàn trên/dưới cho giao diện TikTok/Reels.
6. **Duyệt và xuất.** Khách duyệt; xuất 9:16, 30–45 s.

## Chưa xác định (điền dần khi train)

- Chọn cách tạo clip (cả hai chưa chạy thử, thông số đọc từ Kling MCP ngày 2026-12-22):
  - **Cách A, một cú máy:** `kling-video-v4_0`, khung đầu + khung cuối + tối đa 10 ảnh mốc ở giữa, 3–30 s, 9:16, 720p. Không có mối nối phải ghép. Thử trước.
  - **Cách B, từng cặp ảnh:** `kling-video-v4_5_preview`, khung đầu + khung cuối, 9:16, có 1080p. Nét hơn, hỏng đoạn nào làm lại đoạn đó, nhưng phải xử lý mối nối.
- Công cụ ghép + phủ chữ (ffmpeg / Remotion / HyperFrames).
- Nguồn ảnh vệ tinh cho cảnh mở đầu. Phải kiểm quyền dùng cho quảng cáo và yêu cầu ghi nguồn. Không để AI vẽ bản đồ: sai vị trí thật.
- Prompt chuyển cảnh: đã có bản nháp trong `examples/chung-cu-68-tang.md`, chưa chạy thử.

## Tham khảo

- `examples/chung-cu-68-tang.md`: kịch bản mẫu đầy đủ (ảnh mốc, dòng thời gian, prompt).
- `research/halden-peaks/PHAN-TICH.md`: kỹ thuật ảnh mốc + clip khung đầu/cuối, các lớp chữ phủ.
- **Đoạn bản đồ (vệ tinh → khu đất), công cụ quan trọng, chưa chạy thử:**
  - `../tools/OpenMontage/.agents/skills/motion-graphics/categories/maps/` (`module.md` + `bake-basemap.mjs`): ảnh vệ tinh Esri, zoom từ globe xuống, xuất MP4 + `coords.json` để vẽ viền/nhãn khớp bản đồ. Miễn phí, không key.
  - `../tools/video-trials/remotion-dev_skills/skills/remotion-best-practices/remotion-maps/`: Remotion + MapLibre/Mapbox/MapTiler/CesiumJS (bay 3D; toà nhà 3D thật cần Google Map Tiles key có billing).
  - `research/doi-thu/maptake.md`: 6 format BĐS của Maptake để đối chiếu.
