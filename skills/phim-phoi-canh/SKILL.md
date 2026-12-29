---
name: phim-phoi-canh
description: Làm phim giới thiệu dự án trông như quay thật từ ảnh phối cảnh có sẵn (không dựng khối 3D). Dùng khi user gửi ảnh phối cảnh dự án và muốn video kiểu motionsites, toà nhà mọc lên từ đất trống, chọn tầng rồi bay vào căn hộ.
---

# Phim từ ảnh phối cảnh

User đã chê khối 3D là "không triệu đô". Kiểu này giữ toà nhà lấy từ ảnh phối cảnh thật, còn cảnh chưa có ảnh (công trường, sảnh, căn hộ) thì tạo bằng AI mã nguồn mở rồi cho chuyển động.

Mẫu: `engine/samples/peninsula/1-dung-toa`, `2-chon-tang` và `3-xay-can` (90 giây, xây căn hộ từ bản vẽ). Khổ ngang 1920x1080 (`"w"`, `"h"` trong spec).

## Thứ tự làm

1. **Xem tài liệu dự án.** Ghi ra số liệu có thật (số tầng, tiện ích, diện tích). Chỉ dùng số có trong tài liệu.
2. **Ảnh phối cảnh nhìn từ trên cao là nền.** `tools/canh-quay-ai/lop.py` tách lớp: ảnh gốc, nền chưa có toà nhà, khung bê tông, cần cẩu.
3. **Tạo ảnh tĩnh** bằng `gen.py` (câu mô tả trong `jobs.py`). Cảnh cùng góc với ảnh gốc thì đưa ảnh gốc vào `refs`.
4. **Xem từng ảnh.** Toà nhà bị AI vẽ khác thì dán lại điểm ảnh gốc, làm mềm mép.
5. **Cho ảnh chuyển động** bằng `wgen.py` rồi `wdec.py`. Chép khung hình vào `samples/<dự án>/clip/<tên>/0000.jpg`, ghi số khung vào `"clips"`.
6. **Xem ảnh tĩnh ở nhiều mốc** (`anh-tinh.mjs`) rồi mới xuất video.

## Hai phim có sẵn (`engine/styles/phoi-canh/`)

- `dung-toa`: công trường, toà nhà mọc từng tầng kèm số tầng, tên dự án sau lưng toà nhà, hoàng hôn, logo. `moc` là các mốc giây, `may` là đường máy quay `[giây, [x, y, phóng]]`.
- `chon-tang`: con trỏ chọn nhóm tầng, thẻ thông tin, bấm nút, bay xuống, vào sảnh, vào căn hộ. `tang` là các nhóm tầng, `canh` là các cảnh sau khi bấm, `nhan` là nhãn chữ.

- Phần `xayCan` (trong phim `chon-tang`): bản vẽ, xây tường, hoàn thiện, đặt nội thất, đi từng phòng. Xem mục dưới.

Đổi sang dự án khác phải đo lại viền toà nhà và vị trí từng tầng trong `thap.js`.

## Xây căn hộ từ bản vẽ (`xay-can.js`)

User muốn thấy căn hộ được phục dựng từ bản thiết kế, đi sâu vào từng phòng, không chỉ bề ngoài toà nhà.

1. Phóng to mặt bằng, đo toạ độ tường, cửa, kính, nội thất trên ảnh. Ghi vào `can-ho.js`. Hai chiều có thể lệch tỉ lệ, nên đổi ra mét riêng cho chiều ngang và chiều dọc theo kích thước ghi trên bản vẽ.
2. Chọn góc máy trong `goc-may.js`, chụp khuôn: `node khuon.mjs <thư mục> khach:tho khach:xong khach:ma khach:do`. Toàn căn (`tong`) cần thêm `tong:mat`.
3. Đưa khuôn cho AI vẽ thành ảnh thật, ba ảnh mỗi góc: `t_` lúc xây thô, `c_` đủ nội thất, `e_` hoàn thiện nhưng trống (tạo từ ảnh `c_`).
4. `tach-do.py` tạo các lớp vào `samples/<dự án>/anh/can/`.
5. `xay-can.js` chiếu ảnh lên khuôn, nên tường mọc lên và máy quay đi có chiều sâu thật mà hình vẫn là ảnh thật. Máy quay chỉ đi quanh góc chụp khoảng nửa mét, đi xa hơn sẽ lộ chỗ kéo giãn.

Lỗi đã gặp và cách sửa:

- **AI xây bịt ô cửa kính trong ảnh gạch thô.** Chạy `mo-cua.py <phòng>` để mở lại đúng ô cửa trong khuôn.
- **AI vẽ thêm cửa sổ không có trong bản vẽ** (đã gặp ở bếp và phòng tắm). So từng ảnh với khuôn. Tường trơn thì tô kín bằng màu tường, tường ốp đá thì nhờ AI vẽ lại với ảnh đó làm mẫu.
- **Đồ đạc rơi từ cao xuống bị lộ hoa văn sai** (mặt ghế in hình bàn). Bàn và ghế che nhau thì cho rơi cùng lúc, độ cao khoảng 0,3 m.
- **Đồ gắn liền** (tủ bếp, tủ âm tường) ghi vào `coSan`, để có sẵn từ lúc hoàn thiện, không thả xuống.
- **Món nằm ngoài góc nhìn** ghi vào `an` của phòng đó.
- Sửa ảnh `c_` xong phải làm lại ảnh `e_` rồi chạy lại `tach-do.py`.

Chữ do AI viết trong ảnh hay sai chính tả (đã gặp "PENINISULA"). Luôn phóng to đọc từng chữ cái.

## Công cụ AI (chạy máy riêng, không tốn tiền)

| Việc | Mô hình | Giấy phép |
|---|---|---|
| Ảnh tĩnh | FLUX.2-klein-4B | Apache-2.0 |
| Ảnh thành cảnh quay | Wan2.2-TI2V-5B, bản Turbo 4 bước | Bản gốc Apache-2.0. Trang bản Turbo của quanhaol không ghi giấy phép, cần xác nhận trước khi bán dịch vụ |

Đo trên máy 4 nhân, 15 GB RAM, không card đồ hoạ: ảnh 2 tới 6 phút, cảnh quay 2 tới 3 giây mất 20 tới 35 phút. Có card đồ hoạ thì nhanh hơn nhiều.

Tính chuyển động (`wgen.py`) và xuất hình (`wdec.py`) phải là hai lần chạy riêng. Chạy chung thì tràn RAM, bị tắt giữa chừng.

## Bắt buộc

- Ghi "Hình ảnh minh hoạ" và nói rõ cảnh nào tạo bằng AI, ngay trong video.
- Nội thất do AI vẽ không đúng mặt bằng thật. Phải nói cho user biết, không giới thiệu như ảnh thật của căn hộ.
- Khi đăng, bật nhãn nội dung AI của nền tảng.
