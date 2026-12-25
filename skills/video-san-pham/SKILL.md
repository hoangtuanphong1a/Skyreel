---
name: video-san-pham
description: Làm video dọc khoảng 30 giây quảng bá một sản phẩm cầm tay (bàn chải điện, bình giữ nhiệt, mỹ phẩm, đồ gia dụng), dựng sản phẩm và bối cảnh 3D như thật bằng Blender, giọng đọc tiếng Việt, chữ và chuyển cảnh. Dùng khi user gửi clip quảng cáo sản phẩm mẫu, đưa tên hoặc ảnh sản phẩm và muốn có video bán hàng, review, giới thiệu tính năng.
---

# Video quảng bá sản phẩm 30 giây

> v0.1 (2026-12-24), rút từ một video: `engine/samples/ban-chai/` (bàn chải điện P/S S100 Pro). Sửa file này sau mỗi lần user nhận xét.

## 1. Mổ xẻ clip mẫu, chỉ học nhịp

Đếm cảnh, độ dài mỗi cảnh, mỗi cảnh khoe điều gì. Mẫu bình giữ nhiệt: 9,5 giây, 6 cảnh, mỗi cảnh đúng một điểm, mở và kết bằng đội hình đủ màu. Không lấy lại hình, tiếng hay lời của mẫu.

## 2. Sự thật về sản phẩm

- Số liệu lấy từ trang chính hãng, ghi link vào `docs/NHAT-KY.md`. Không có nguồn thì không nói.
- Không nói giá, khuyến mãi, công dụng chữa bệnh khi user chưa đưa.
- Xin user 3 đến 6 ảnh thật nhiều góc. Không có ảnh thì vẫn dựng được dáng theo mô tả, nhưng phải ghi trên video "Mô hình 3D minh hoạ" và nói rõ với user là chưa giống từng chi tiết.
- Đăng quảng cáo có tên thương hiệu thì nhắc user cần quyền dùng tên, logo.

## 3. Kịch bản

| Đoạn | Giây | Việc |
|---|---|---|
| Mở | 4 | Nói đúng nỗi khó chịu, sản phẩm có mặt ngay từ khung đầu |
| Tên + điểm mạnh nhất | 6 | Xoay sản phẩm, rồi quay cận chỗ tạo ra khác biệt |
| 3 đến 4 điểm nữa | 3 mỗi điểm | Mỗi điểm một cảnh, một góc máy, một con số to |
| Kết | 6 | Bảo hành, đủ màu, câu hỏi để người xem bình luận |

Khoảng 85 đến 95 chữ cho 30 giây. Giọng nữ đã duyệt: xem `engine/giong-nu/README.md` (chính là `Ngọc Huyền`).

## 4. Dựng hình bằng Blender

`engine/blender/ban-chai.py` là mẫu để chép ra sản phẩm mới. Blender cài qua pip (`pip install bpy`, cần đúng bản Python mà gói hỗ trợ; bản đã chạy là bpy 5.3.1 với Python 3.13), không cần mở phần mềm, không cần card đồ hoạ.

Những thứ làm vật thể trông thật, theo thứ tự đáng làm:
1. **Nắng xiên qua tán lá** (vật chắn sáng đặt ngoài khung), bóng lá đổ lên tường.
2. **Độ sâu trường ảnh** đúng như ống kính 50 đến 60 mm, khẩu 2 đến 4,5.
3. **Có cả căn phòng sau lưng máy quay** để gương và viền crôm có thứ mà phản chiếu. Thiếu thì kim loại xám xịt.
4. Cạnh nào cũng bo; vật liệu có lớp phủ bóng nhẹ; vân đá, gạch, khăn.
5. Màu AgX, tương phản cao, phơi sáng khoảng +0,12. Sáng quá thì hình bạc màu.

Lỗi đã gặp: giọt nước và thuỷ tinh ra màu đen (cho ánh sáng đi thẳng qua ở tia bóng, hàm `clear_shadow`); bọt toàn bong bóng trong thì ra xám (trộn hai phần ba hạt trắng đục); gương soi thấy đầu tia nước bị cụt (tắt `visible_glossy` của tia nước); bong bóng trước gương bị nhiễu hạt (khử nhiễu mức `ACCURATE` cho cảnh bọt, nước); bọt và nước cần nền sáng phía sau, nên cho gương soi cửa sổ; đèn báo sáng quá thì trắng bệch mất màu (độ sáng 1,5 đến 2,5).

Chừa chỗ cho chữ bằng `SHIFT` (lệch ống kính): đầu sản phẩm nằm dưới 17% khung hình, logo nằm trên 80%.

## 5. Các bước chạy

```bash
python engine/am-thanh.py engine/samples/<ten>          # giọng + nhạc, ghi mốc vào spec.json
python engine/samples/<ten>/ghi.py                      # chữ, chuyển cảnh, tiếng động theo mốc lời đọc
python engine/hieu-ung.py engine/samples/<ten>          # chỉ chạy một lần sau mỗi lần am-thanh.py
python engine/blender/ban-chai.py engine/samples/<ten> thu --at 2,8,12 --w 360 --spp 16      # duyệt ảnh tĩnh
python engine/blender/ban-chai.py engine/samples/<ten> engine/samples/<ten>/khung --thua 3 --w 720 --spp 8
python engine/blender/noi-khung.py engine/samples/<ten>/khung engine/samples/<ten>/khung-du
node engine/render.mjs --spec engine/samples/<ten>/spec.json --out engine/samples/<ten>/<ten>-v1.mp4
```

- `--thua 3`: cảnh chỉ có máy quay trôi thì dựng 1 trong 3 khung rồi nội suy bằng RIFE (cách tải model ở đầu `noi-khung.py`; đã thử dòng quang học thường, lá cây và mép gương bị méo); cảnh bọt dựng 1 trong 2, cảnh nước vẫn dựng đủ.
- Mất khoảng 13 giây một khung 720x1280 trên máy 4 nhân, cả video khoảng 1 giờ rưỡi. Dừng giữa chừng chạy lại thì làm tiếp phần thiếu.
- `render.mjs` chạy khoảng 1 khung một giây. Muốn nhanh thì chia 4 đoạn bằng `--from --to --mute 1 --keep 1`, chạy cùng lúc rồi ghép PNG bằng ffmpeg.
- Chốt giọng trước khi dựng hình, vì đổi giọng là đổi độ dài từng cảnh.

## 6. Kiểu chữ và chuyển cảnh

`engine/styles/san-pham/compose.html`, cách ghi spec nằm ở đầu file. Chữ: tựa, số đếm lên, danh sách bật sáng theo lời, đồng hồ, đếm ngày, chấm màu. Chuyển cảnh: phóng nhoè, quạt ngang, rơi dọc, bong bóng mở ra, mờ dần. Mỗi lần chuyển chọn kiểu hợp nội dung (vào cảnh nước thì rơi dọc, ra khỏi cảnh bọt thì bong bóng).

## 7. Kiểm trước khi giao

Xem ảnh tĩnh ở giữa mỗi cảnh, đúng lúc chuyển cảnh, và khung đầu, khung cuối. Chữ không đè đầu sản phẩm. Máy nghe lại lời đọc. Nói rõ với user cái gì chưa kiểm được, ví dụ chưa nghe bằng tai.
