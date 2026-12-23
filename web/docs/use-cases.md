# SkyReel web: các tình huống dùng

Mỗi mục ghi bước bấm và kết quả mong đợi. Kiểm ở 2 cỡ màn hình: 1536x695 và 1920x1080. Chạy `npm run dev` trong `web/`, mở http://localhost:5173 (hoặc cổng đang dùng).

Trạng thái ở cuối mỗi mục ghi rõ lần kiểm gần nhất: **đã chạy thật** (bấm trên trình duyệt) hay **chỉ có test tự động** hay **chưa kiểm**.

## 1. Tạo video từ địa chỉ và ảnh

1. Đăng nhập bằng email bất kỳ.
2. Trang chủ: chọn loại "Bất động sản", gõ mô tả, chọn vị trí (gõ địa chỉ hoặc Tab để lấy vị trí demo).
3. Bấm tạo: app dựng bản nháp từ mẫu rồi mở editor.
4. Cột trái, tab Nguồn > Ảnh dự án: thả ảnh JPG/PNG/WebP. Ảnh hiện với nhãn "Khác", đổi nhãn bằng dropdown.
5. Kéo ảnh vào track V1, hoặc bấm dấu cộng trên ảnh: ảnh điền vào cảnh ảnh còn trống tại playhead, nếu không có thì chèn cảnh mới.
6. Bấm Phát: cảnh bản đồ bay, chuyển vào nhà, cảnh ảnh chạy kiểu chuyển động đã chọn.

Kết quả: video nháp xem được ngay trên khung xem trước, tự lưu sau 0,8 giây.

Trạng thái: bước 1 đến 3 có test tự động; bước 4 có test (PDF bị từ chối, ảnh hợp lệ có nhãn Khác); kéo ảnh thật vào V1 **chưa kiểm** trên trình duyệt.

## 2. Sửa thẻ giá

1. Mở dự án, chọn thẻ "Từ 2,8 tỷ" trên track T1 (hoặc bấm "Thêm thẻ giá" ở thanh công cụ timeline).
2. Bảng Thuộc tính: sửa ô Giá, rời ô hoặc Enter.
3. Đổi kiểu thẻ, màu, điểm gắn, hiệu ứng vào, thời gian hiện.
4. Ctrl+Z để huỷ.

Kết quả: thẻ trên khung xem đổi ngay; mỗi lần sửa là một bước undo. Thẻ gắn trên khung hình kéo được trực tiếp khi đang dừng.

Trạng thái: test tự động (sửa chữ + undo); bảng thuộc tính **đã chạy thật** (xem hiển thị).

## 3. Đổi điểm hạ cánh

1. Trên hàng Chương của timeline, kéo cờ "Hạ cánh" sang trái/phải.
2. Bấm vào cờ: bảng Thuộc tính hiện 4 kiểu chuyển vào nhà (Lao xuyên mây, Zoom vào ảnh, Cắt thẳng, Lật cảnh) và thời lượng.
3. Phát lại đoạn quanh điểm hạ cánh.

Kết quả: chương Trên cao / Vào nhà đổi độ dài theo cờ; hiệu ứng chuyển đúng kiểu đã chọn.

Trạng thái: test tự động (kéo cờ, đổi kiểu); hiệu ứng mây **đã chạy thật** ở 7,9 s.

## 4. Thêm điểm trên bản đồ

1. Tab Nguồn > Bản đồ: gõ "sân bay Long Thành".
2. Bấm biểu tượng tuyến đường ở một kết quả: app đo đường lái xe từ dự án.
3. Bấm "Tô khu đất", bấm từng góc trên khung xem, bấm lại góc đầu để khép, kéo góc để sửa, Enter để lưu.
4. Bấm "Tìm tiện ích" với bán kính 1, 2 hoặc 5 km.

Kết quả: tuyến xanh vẽ trên bản đồ kèm số phút; khu đất tô màu; mỗi thứ thêm thành một clip trên track V2.

Trạng thái: **đã chạy thật** (tìm kiếm, đo đường 22 phút, tô khu đất 4 góc). Tiện ích quanh vị trí demo bán kính 2 km trả 0 kết quả, chưa thử vị trí khác.

## 5. Dùng mẫu

1. Trang Mẫu: chọn một mẫu (BĐS, review sản phẩm hoặc review địa điểm).
2. Bấm dùng mẫu, chọn vị trí nếu mẫu cần.

Kết quả: dự án mới có sẵn cảnh, thẻ, nhạc theo mẫu; mẫu review sản phẩm không bắt nhập vị trí.

Trạng thái: test tự động.

## 6. Vượt hạn mức gói

1. Gói Miễn phí: kéo dài video quá 15 giây (kéo mép clip cuối).
2. Bỏ chọn mọi thứ: bảng Thuộc tính báo "Gói Miễn phí chỉ xuất tối đa 15 giây" kèm link Xem bảng giá.
3. Bấm Xuất video: độ phân giải 1080p/4K bị khoá, có cảnh báo độ dài.
4. Tạo quá số dự án của gói: báo lỗi giới hạn dự án.

Kết quả: không mất dữ liệu; người dùng biết phải cắt bớt hoặc nâng gói.

Trạng thái: test tự động. Nút Xuất hiện chỉ báo "Tính năng xuất đang hoàn thiện".

## 7. Dịch vụ bản đồ lỗi

1. Tắt mạng (hoặc chặn nominatim / overpass / router.project-osrm.org).
2. Tìm địa điểm, tìm tiện ích, đo đường.

Kết quả: tìm kiếm và tiện ích báo lỗi tiếng Việt "kiểm tra mạng rồi thử lại" ngay dưới ô; đo đường lùi về đường thẳng và gắn nhãn "ước tính". Ảnh vệ tinh không tải được thì khung bản đồ để trống, editor vẫn dùng được (dự kiến, chưa thử).

Trạng thái: test tự động cho phần api (lỗi mạng, đường thẳng ước tính). **Chưa kiểm** bằng cách tắt mạng thật.
