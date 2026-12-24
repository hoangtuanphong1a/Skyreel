# Framework edit video trên web và ý tưởng tool lẻ

Ghi chú nghiên cứu ngày 2026-12-23. Mục đích: chọn nền móng cho cửa sổ sửa video của SkyReel và lên danh sách tool lẻ tính credit cho môi giới / chủ đầu tư bất động sản.

> Giấy phép lấy từ kết quả tìm kiếm và README, **chưa đọc file LICENSE gốc** của từng repo. Trước khi tích hợp cái nào: đọc LICENSE ở đúng phiên bản định dùng và ghi vào bảng dưới, giống quy trình ở `docs/GIAY-PHEP-LAM-NET-ANH.md`.

## SkyReel đang có gì

- Engine server: `engine/render.mjs` (puppeteer chụp từng khung + ffmpeg), cảnh vệ tinh `satellite.mjs`. Hiệu ứng vệ tinh là phần duy nhất user đánh giá đạt.
- Cửa sổ sửa video `/video/:id/sua`: chỉ sửa chữ từng cảnh rồi render lại trên server, chưa có timeline.
- HyperFrames đã cài ở `tools/video-trials` (HTML ra video, cùng họ cách làm với engine).

## Các nhóm công cụ

### 1. Editor hoàn chỉnh mã nguồn mở (lấy làm mẫu giao diện timeline)

| Tên | Giấy phép | Ghi chú |
|---|---|---|
| OpenCut (OpenCut-app/OpenCut) | MIT | Thay thế CapCut, rất nhiều sao. Đang viết lại từ đầu, dự kiến có Editor API. Hợp để tham khảo bố cục timeline; MIT nên được lấy code, giữ thông báo bản quyền. |
| OpenReel Video | Chưa xác minh | React + WebCodecs + WebGPU, timeline nhiều track, chạy hoàn toàn trong trình duyệt. |
| KubeezCut, FreeCut | KubeezCut MIT (theo tác giả), FreeCut chưa xác minh | Cần Chromium mới (WebGPU, OPFS). |

### 2. SDK nhúng timeline vào app React

| Tên | Giấy phép | Ghi chú |
|---|---|---|
| Twick (`@twick/studio`) | Sustainable Use License 1.0 | Dùng trong app thương mại được, tự host được, nhưng không được bán lại / đổi tên làm SDK. Xuất video ngay trong trình duyệt bằng WebCodecs + FFmpeg.wasm. Các package khác của Twick có thể khác giấy phép. |
| OpenVideo `react-video-editor` | Chưa xác minh | Bộ khởi đầu dùng WebCodecs + PixiJS v8: cắt, tách, bắt dính. |
| Elah | Chưa xác minh | Tự giới thiệu là engine + timeline SDK, dùng mediabunny. Còn mới. |
| IMG.LY CE.SDK (bản video) | Trả phí, báo giá riêng | Chất lượng thương mại, có plugin AI. Không có license thì xuất có watermark. |

### 3. Dựng video bằng code (thay thế / bổ sung engine hiện tại)

| Tên | Giấy phép | Ghi chú |
|---|---|---|
| Remotion | Miễn phí cho cá nhân và công ty tối đa 3 người; đông hơn phải mua Company License (khoảng 25 USD/tháng/người tạo, hoặc 0,01 USD/lần render tối thiểu 100 USD/tháng) | Mạnh nhất hệ sinh thái React: `@remotion/player` xem trước trong web, render server hoặc Lambda. Cách làm giống engine SkyReel (React/HTML ra khung hình). |
| Motion Canvas | MIT | Animation bằng code TypeScript, có editor xem trước. |
| Revideo | MIT | Nhánh từ Motion Canvas, hướng render qua API. Cần xem repo còn được bảo trì không. |
| HyperFrames | (đã cài, xem `tools/video-trials`) | HTML ra video. |

### 4. Thư viện tầng thấp (xử lý video trong trình duyệt)

| Tên | Giấy phép | Ghi chú |
|---|---|---|
| Mediabunny | MPL-2.0 | Đọc / ghi / chuyển định dạng video bằng WebCodecs. Dùng thương mại kể cả mã đóng; chỉ phải công bố phần sửa trong chính file của Mediabunny. Remotion cũng dùng nó. Không cần license Remotion nếu chỉ dùng Mediabunny. |
| FFmpeg.wasm | Lõi FFmpeg LGPL/GPL tuỳ bản build | Nặng (vài chục MB), chậm hơn ffmpeg server. |
| Diffusion Studio Core | Bản trước 1.6.0: MPL-2.0. Bản mới: phi thương mại hoặc phải giữ watermark, muốn bỏ phải mua key | **Không dùng bản mới.** |

### 5. API dựng video trên cloud (trả theo phút)

| Tên | Ghi chú |
|---|---|
| Shotstack | API JSON + editor template, có sandbox miễn phí (có watermark); giá theo độ phân giải. |
| Creatomate | Điền template bằng một request hoặc một dòng bảng tính; giá theo phút. |

Hai dịch vụ này làm nhanh nhưng phụ thuộc bên ngoài, tốn tiền mỗi lần render, khó tạo khác biệt. Không hợp làm lõi.

## Đề xuất cho SkyReel

1. **Giữ engine server** (puppeteer + ffmpeg) làm lõi render, vì cảnh vệ tinh đạt nằm ở đây.
2. **Timeline trong web: tự làm bằng React, tham khảo bố cục OpenCut (MIT).** Dùng **Mediabunny** để xem trước, cắt, ghép nhanh ngay trong trình duyệt. Bản xuất cuối vẫn render trên server.
3. **Remotion** chỉ đáng cân nhắc nếu muốn viết lại các cảnh bằng React và dùng `@remotion/player`. SkyReel còn nhỏ thì miễn phí, nhưng đông hơn 3 người sẽ phải trả phí.
4. **Tránh:** Diffusion Studio bản mới (phi thương mại), CE.SDK (đắt, khoá nhà cung cấp) khi chưa có doanh thu.

## Ý tưởng tool lẻ tính credit cho bất động sản

Xếp theo độ hữu ích với môi giới và mức dễ làm. "Có sẵn" nghĩa là máy dev đã có thư viện hoặc model.

| # | Tool | Giải quyết việc gì | Công nghệ dự kiến | Trạng thái |
|---|---|---|---|---|
| 1 | Làm nét ảnh | Ảnh tờ rơi, ảnh phòng nhỏ và mờ | Real-ESRGAN (BSD-3) | Đang thiết kế (`docs/superpowers/specs/2026-12-23-tool-lam-net-anh-design.md`) |
| 2 | Video vị trí dự án | Nhập địa chỉ ra clip bay vệ tinh xuống dự án, kèm tên và khoảng cách tới điểm nổi bật | `satellite.mjs` (đã có, user đánh giá đạt) | Có sẵn, chỉ cần tách thành tool |
| 3 | Phụ đề tự động | Video môi giới quay tay cần phụ đề tiếng Việt | faster-whisper (MIT), model đã có trong máy | Có sẵn |
| 4 | Xoá chữ / logo / vật thể trên ảnh | Bỏ logo sàn khác, mũi tên, số điện thoại trên tờ rơi | LaMa (code Apache-2.0; cần kiểm tra giấy phép dữ liệu train) | Cần tải model, kiểm tra giấy phép |
| 5 | Tách nền / cắt tòa nhà | Làm ảnh quảng cáo, chữ nằm sau tòa nhà | rembg (MIT), model isnet có trong máy (cần kiểm tra giấy phép model) | Có sẵn |
| 6 | Thay bầu trời | Ảnh chụp trời xám thành trời xanh / hoàng hôn | Tách vùng trời + ghép ảnh trời có bản quyền | Cần nghiên cứu model |
| 7 | Đổi khung 16:9 sang 9:16 | Video ngang của chủ đầu tư thành video dọc TikTok / Reels | ffmpeg + bám chủ thể | Làm được với công cụ có sẵn |
| 8 | Bộ nhận diện môi giới | Gắn logo, thẻ tên + số điện thoại vào cuối mọi video | Engine hiện tại | Làm được |
| 9 | Xuất đa nền tảng | Một video ra đủ cỡ TikTok, Reels, Shorts, Facebook, kèm ảnh bìa | ffmpeg | Làm được |
| 10 | Làm mờ biển số / khuôn mặt | Ảnh đường phố quanh dự án | Model phát hiện mặt / biển số (kiểm tra giấy phép) | Cần nghiên cứu |
| 11 | Giọng đọc | Lồng tiếng giới thiệu căn | Vbee (anh của user đã chuẩn bị) | Chờ tích hợp |
| 12 | Ảnh thành clip bay (AI) | Phối cảnh tĩnh thành clip máy quay bay xuyên | Kling (trả phí theo lần, credit cao) | Đã thử tay, chưa nối |
| 13 | Đọc tờ rơi ra thông số | Lấy diện tích, giá, số phòng từ tờ rơi điền sẵn vào video | OCR (vd. PaddleOCR, Apache-2.0) | Cần nghiên cứu |

Ba tool nên làm sau làm nét ảnh: **2 (video vị trí)** vì đã có engine đạt, **3 (phụ đề)** và **7 (đổi khung)** vì công cụ có sẵn và môi giới dùng hằng ngày.

## Nguồn

- OpenCut: https://github.com/OpenCut-app/OpenCut
- OpenReel: https://github.com/Augani/openreel-video
- Twick: https://ncounterspecialist.github.io/twick/docs/packages/studio/
- OpenVideo react-video-editor: https://github.com/designcombo/react-video-editor
- Remotion license: https://www.remotion.dev/docs/license , https://www.remotion.dev/docs/license/faq
- Mediabunny: https://github.com/Vanilagy/mediabunny
- Diffusion Studio core: https://github.com/diffusionstudio/core , https://npmjs.com/package/%40diffusionstudio%2Fcore
- IMG.LY CE.SDK: https://img.ly/pricing , https://img.ly/docs/cesdk/js/licensing-8aa063/
- Shotstack / Creatomate: https://shotstack.io/vs/creatomate-alternatives/ , https://www.wireflow.ai/blog/creatomate-vs-shotstack
- LaMa: https://huggingface.co/smartywu/big-lama/raw/main/README.md
