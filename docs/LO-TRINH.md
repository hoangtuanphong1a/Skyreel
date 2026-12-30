# Lộ trình SkyReel

Cập nhật: 2026-12-30. SkyReel đang là bản thử nghiệm, chưa phải sản phẩm bán được.

## Đích cuối

Môi giới tự nhập thông tin dự án trên web, duyệt hình, rồi tải về video có đủ chữ và tiếng, đăng được ngay và chịu trả tiền.

## Đang ở đâu

- Web làm được hai kiểu video: Căn hộ và Bản đồ 3D. Kiểu Căn hộ đã xuất được video thật. Kiểu Bản đồ 3D duyệt ảnh tĩnh xong thì render ngay trong trình duyệt của khách, ra mp4 (đã thử với một job có sẵn dữ liệu).
- Render trên máy chủ bằng CPU chậm: video 46 giây ước khoảng 65 phút.
- Render bằng card đồ hoạ trong trình duyệt (Intel Iris Xe) đã ra video Bản đồ 3D 46 giây đủ chữ và tiếng, mất hơn 2 phút. Cách này đã nối vào web ngày 2026-12-30, mới chạy trên máy ở nhà, chưa đưa lên mạng.
- Video đó dựng theo mạch của một video mẫu nên chỉ dùng nội bộ để kiểm kỹ thuật, không đăng. Bước 1 còn thiếu mạch phim riêng của SkyReel.
- Dự án mới cần khoảng 13 phút chuẩn bị: tải bản đồ, tính đường đi, thu giọng đọc.
- Bản demo trên mạng chỉ để xem giao diện và video mẫu, không tạo được video.

## Các bước

| Bước | Việc chính | Đạt khi |
|---|---|---|
| 1. Một video hoàn chỉnh | Render Bản đồ 3D trên trình duyệt, đủ chữ, ghim, bảng giá, phụ đề, tiếng, ra file mp4 (đã xong); làm mạch phim riêng, không theo video mẫu (chưa làm) | Có video khoảng 46 giây, xem thấy đăng được |
| 2. Môi giới thật xem | Làm video cho 3 đến 5 dự án thật, đưa môi giới xem | Có người muốn dùng hoặc hỏi giá |
| 3. Khách tự làm được | Nối cách render mới vào web (đã xong), rút ngắn khâu chuẩn bị, chặn toạ độ sai, báo lỗi dễ hiểu | Người lạ tự làm xong video mà không cần giúp |
| 4. Chạy thật và thu tiền | Đưa máy chủ lên mạng, thanh toán, giới hạn lượt theo gói | Có khách đầu tiên trả tiền |
| 5. Mở rộng | Thêm kiểu video, toà nhà giống thiết kế thật, video review sản phẩm | Quyết định sau bước 4 |

Bước 2 quyết định có đi tiếp hay không. Nếu không môi giới nào muốn dùng thì dừng lại và đổi kiểu video, chưa làm bước 3.

## Tạm gác

Thêm kiểu video mới, thuê máy chủ có card đồ hoạ, sửa giao diện. Các việc này chưa giúp qua được bước 1 và bước 2.
