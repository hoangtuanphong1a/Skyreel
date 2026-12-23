# PT Film: video bản đồ sân bay Long Thành

Nguồn: TikTok @ptfilmproduction, video 7626030058813050119 (xem 2026-12-23). User đánh giá là **nguồn chất lượng, hướng cần nghiên cứu**. `frames.jpg`: 12 khung từ 0.2s đến 15.4s (chỉ để học, không dùng lại).

## Thông số

- 15.5 giây, **ngang 16:9** (bản TikTok 1024×576).
- Làm bằng **Google Earth (Studio) + After Effects**, theo caption: *không* dùng plugin GEOlayers 3 vì cần nhà, đường, địa hình thật và zoom sâu vẫn rõ để "làm demo dự án".
- Góc dưới có chữ ghi nguồn "Google Earth · Airbus, Maxar Technologies".

## Dòng thời gian (đọc từ khung)

| Giây | Camera | Lớp phủ |
|---|---|---|
| 0–1.5 | Nhìn thẳng từ trên cao, **xuyên qua lớp mây** rồi hạ xuống | Khu sân bay đã tô cam ngay từ khung đầu |
| 1.5–4.5 | Tiếp tục hạ, xoay nhẹ | Chữ "SÂN BAY LONG THÀNH" chạy dọc khu đất; máy bay 3D bắt đầu bay qua |
| 4.5–9 | Gần như đứng yên, trôi rất chậm | Lần lượt bật: nhãn "CAO TỐC" (tuyến đường tô đỏ, có xe vàng chạy), "100 TRIỆU hành khách/năm", "16 TỶ USD tổng mức đầu tư", "5.000 HECTA quy mô tổng thể" (vòng sóng lan từ tâm), ảnh nhỏ "NHÀ GA", "ĐƯỜNG BĂNG", "ĐƯỜNG BỘ" |
| 9–15.5 | **Nghiêng camera thành góc chéo 3D** (từ nhìn thẳng xuống thành nhìn xiên về chân trời), lùi ra | Lớp phủ nằm bám mặt đất theo phối cảnh; đường cao tốc chạy chéo khung |

## Kỹ thuật nhận ra

1. **Khu đất tô màu bám mặt đất.** Đa giác cam bán trong suốt + viền trắng, giữ đúng vị trí khi camera nghiêng. Trong AE: dữ liệu camera 3D xuất từ Google Earth Studio → lớp đặt trên mặt phẳng mặt đất.
2. **Nhãn kiểu thẻ đỏ nghiêng**: khối đỏ + chữ trắng đậm in hoa + dòng phụ nhỏ, nối với điểm trên bản đồ bằng **đường dẫn mảnh + vòng tròn đích**. Số liệu là điểm nhấn (100 TRIỆU, 16 TỶ USD, 5.000 HECTA).
3. **Vật thể 3D chuyển động**: máy bay bay qua, xe chạy trên cao tốc. Làm cảnh sống động mà không cần AI tạo hình.
4. **Ảnh chèn nhỏ** (nhà ga, đường băng) trong khung viền trắng đặt tại vị trí trên bản đồ: chỗ để đưa **ảnh phối cảnh đối tác gửi** vào.
5. **Mây mở màn**: hạ camera xuyên mây ở giây đầu làm hook.
6. **Tông màu**: hạ sáng/bão hoà ảnh vệ tinh (xanh đậm, tối) để cam và đỏ nổi lên. Một màu nhấn duy nhất.
7. **Mở đầu thẳng đứng → kết bằng góc xiên**: đổi phối cảnh tạo cảm giác "3D" dù nền là ảnh vệ tinh.

## Ứng dụng cho SkyReel

- Đây chính là **đoạn "ngoài"** (vị trí, quy mô, kết nối hạ tầng) cho video BĐS Việt Nam: kiểu nội dung môi giới VN rất hay dùng (gần sân bay, cao tốc, tổng vốn đầu tư).
- Làm lại không cần AE, dùng bộ skill bản đồ trên máy (xem `skills/video-bds/SKILL.md` phần Tham khảo):
  - Nền vệ tinh + zoom/nghiêng: `bake-basemap.mjs` (MapLibre + Esri; có `PITCH`, `BEARING`) hoặc `remotion-maps` (Mapbox có pitch, Cesium cho 3D).
  - Đa giác khu đất + nhãn + đường dẫn: SVG/Remotion vẽ theo `coords.json` khi camera giữ yên. **Hạn chế đã biết:** lớp phủ chỉ khớp khi camera đứng yên. Để lớp phủ bám đất lúc camera nghiêng như video này, phải vẽ đa giác *trong* MapLibre/Mapbox (lớp GeoJSON fill/line) thay vì SVG bên ngoài.
  - Máy bay/xe chạy: icon hoặc mô hình nhỏ chạy theo tuyến bằng Turf (`along`).
- Google Earth Studio cho hình đẹp và 3D hơn ảnh Esri phẳng, nhưng điều khoản dùng thương mại và cách tự động hoá cần kiểm riêng. **Chưa kiểm.**
- Video gốc là 16:9; bản cho TikTok/Reels của SkyReel phải dựng lại bố cục 9:16 (nhãn xếp dọc, khu đất ở giữa).
