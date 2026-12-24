# Nghiên cứu: các kiểu video bản đồ vệ tinh (2026-12-24)

Bản đọc đẹp: https://claude.ai/artifact/QgaB8kV8Nf1vZS3GNhmyt4. Quy trình làm: `skills/ban-do-3d/SKILL.md`.

## Đã thử bằng ảnh tĩnh

- Dòng thời gian (`thu-dong-thoi-gian.jpg`): Thủ Thiêm 15/02/2019 (trái) và 17/03/2026 (phải), Sentinel-2. Thấy rõ cầu mới và khu nhà mới. Ảnh 2019 thiếu góc dưới bên phải.
- Địa hình (`thu-dia-hinh.jpg`): Đà Lạt, Sentinel-2 27/03/2025 phủ lên Copernicus DEM, độ cao phóng to. Đủ đẹp ở tầm cao.
- So nhà (`so-sanh-nha.jpg`): hàng trên là video mẫu của người khác, chỉ để học, không dùng lại. Hàng dưới là Savila v1.

Các kiểu còn lại chưa thử.

## Điều khoản nguồn ảnh

| Nguồn | Kết luận | Trang đã đọc |
|---|---|---|
| Google Earth, Earth Studio | Không được cho video quảng cáo, nêu đích danh công ty bất động sản | https://about.google/brand-resource-center/products-and-services/geo-guidelines/ và https://www.google.com/earth/studio/faq/ |
| Google 3D Tiles | Video tối đa 30 giây, chỉ giới thiệu ứng dụng của mình | https://developers.google.com/maps/documentation/tile/policies |
| Esri | Cho tài liệu tiếp thị có ghi nguồn, không nói tới video. Cần hỏi | https://doc.esri.com/en/arcgis-online/latest/reference/static-maps.html |
| Mapbox | Chưa thấy điều khoản cho phép rõ | https://www.mapbox.com/legal/public-use |
| Sentinel-2 | Được sao chép, sửa, phát hành. Trang giấy phép không nhắc riêng tới thương mại. Ghi "Contains modified Copernicus Sentinel data [năm]" | https://ads.atmosphere.copernicus.eu/licences/ec-sentinel |
| Copernicus DEM GLO-30 | Miễn phí theo giấy phép Copernicus | https://registry.opendata.aws/copernicus-dem/ |
| Overture Maps | ODbL, phải ghi nguồn | https://docs.overturemaps.org/attribution |
| Airbus 15 đến 50 cm | Mua được, chưa có giá | https://skywatch.com/geospatial-data-providers/airbus/ |

## Luật

- Nghị định 38/2021: quảng cáo xâm hại chủ quyền 80 đến 100 triệu đồng, quảng cáo sai sự thật 60 đến 80 triệu.
- Nghị định 18/2020 về bản đồ được sửa bởi Nghị định 228/2026 từ 15/08/2026. Mức phạt mới chưa kiểm.
- Flycam phải có giấy phép cho từng chuyến bay.

## Chưa biết

- Cách video mẫu thật sự dựng nhà. Các nhận xét trong skill là từ việc soi khung hình.
