# Mẫu đã làm: catalog và bài học

> Cập nhật 2026-12-24. Nguồn: video, `spec.json`, `loi-doc.json` trong `engine/samples/`, `docs/NHAT-KY.md` và nhận xét của anh. Xem nhanh tất cả mẫu ở trang `/mau` của web (chạy `python engine/xuat-mau-web.py` trước để xuất bản web; thư mục `web/public/mau/` chỉ có ở máy).
>
> Trước khi làm video mới, đọc file này để biết loại đó đã có mẫu chưa, mẫu nào được duyệt và mẫu nào bị chê. Làm xong một mẫu mới thì thêm một dòng vào bảng và ghi bài học.

## Trạng thái duyệt

| Trạng thái | Nghĩa |
|---|---|
| **Đã duyệt** | Anh nói rõ là ưng. Được dùng làm chuẩn |
| **Thử** | Đã dựng, anh chưa chốt. Chỉ tham khảo cách làm, không coi là chuẩn |
| **Bỏ** | Anh chê, không lặp lại |

## Bảng mẫu

| Mẫu | File | Kiểu (`engine/styles`) | Dài | Giọng | Trạng thái |
|---|---|---|---|---|---|
| Savila trên bản đồ 3D | `savila/savila-v1.mp4` | `ban-do-3d` | 63,6 s | Adam bựa, tempo 1.02 | Đã duyệt (anh đánh giá rất cao) |
| Quảng cáo bàn chải điện P/S | `ban-chai/ban-chai-v1.mp4` | `san-pham` | 29,8 s | Ngọc Huyền, tempo 1.06 | Thử. Anh khen cả 4 giọng nữ, chốt Ngọc Huyền làm giọng chính |
| SkyReel làm video BĐS thế nào | `skill-bds/skill-bds-v3.mp4` | `isometric` | 91 s | Adam bựa, takes 4 | Đã duyệt: hình và chuyển cảnh (từ v1), giọng (v3). Lưu thành phong cách `skill-bds` |
| Lãi vay mua nhà | `vay-mua-nha/vay-mua-nha-v1.mp4` | `isometric` | 31 s | không | Thử |
| 8 hiệu ứng vệ tinh 6 giây | `ve-tinh/1..4`, `ve-tinh-2/6..9` | `ve-tinh` | 6 s mỗi cái | không | Hiệu ứng vệ tinh đã duyệt cho BĐS; từng kiểu lẻ vẫn là thử |
| Cắt khối đất (kiểu 5) | đã xoá | `ve-tinh` | 6 s | không | **Bỏ**: anh bảo bỏ |
| So sánh hai khu (kiểu 10) | `ve-tinh-2/10-so-sanh` | `ve-tinh` | 6 s | không | **Bỏ**: anh không đánh giá cao, dừng làm |
| Căn hộ Peninsula 12B | đã xoá | `can-ho` | 24 s | không | **Bỏ**: sản phẩm train lỗi |
| Căn hộ, bản bay 2.5D | đã xoá | `can-ho-bay` | 22,4 s | không | **Bỏ**: sản phẩm train lỗi |
| Vệ tinh ghép clip Kling | đã xoá | ghép tay | 22,5 s | không | **Bỏ**: sản phẩm train lỗi |

Không đưa lên web: `skill-bds-v1`, `v2` (đã có v3). Thư mục `peninsula/`, `ghep/`, `ve-tinh/5-khoi-dat/` đã chuyển vào Thùng rác ngày 2026-12-24.

## Từng mẫu: làm thế nào, học được gì

### Savila (bản đồ 3D, BĐS)

- **Mạch 8 đoạn lời** (`mo, sala, len, duong, toa, deck, gia, ket`): từ trên cao xuống thành phố, khoanh khu đất, dựng toà tháp, đường vào trung tâm kèm số km, quy mô dự án, nhấc toà nhà lên để xem tiện ích, giá kèm phép tính một căn, ngày bàn giao, rồi câu hỏi cuối cho người xem bình luận.
- **Hình:** ảnh vệ tinh làm nền, toà nhà dựng bằng code (ngoại lệ đã duyệt), lên đèn đêm, đường đi vẽ dần. Dữ liệu bản đồ ở `ban-do.json`, `du-lieu.js`.
- **Anh khen:** chiều sâu, khác biệt sáng tối, trời tối thì các phòng lên đèn dần. Giữ ba thứ này cho mọi video bản đồ 3D.
- **Bài học:** mỗi đoạn lời gắn đúng một chuyển động máy quay. Con số (4 km, 184 triệu/m², 37 tỷ) đọc thành chữ trong lời và hiện bằng số trên hình. Kết bằng câu hỏi chọn A hay B để kéo bình luận.

### Bàn chải điện (sản phẩm)

- **Mạch 7 đoạn, mỗi đoạn một tính năng** (`mo, song, che, gio, nuoc, pin, ket`): đoạn mở hỏi vào nỗi khó chịu của người xem ("chải răng mà vẫn thấy chưa sạch hả bạn?"), giữa là mỗi câu một con số, kết bằng bảo hành và câu hỏi chọn màu.
- **Hình:** phòng tắm dựng trong Blender (`engine/blender/`), số liệu lớn màu xanh chạy theo tiếng, có `cuts`, `titles`, `sfx` trong spec.
- **Bài học:** chốt giọng trước khi dựng hình. Nội suy khung bằng RIFE (dòng quang học làm méo lá cây, mép gương). Dựng cả căn phòng phía sau máy quay thì gương và crôm mới phản chiếu thật. Giọng nữ (Ngọc Huyền) với tempo 1.06 hợp quảng cáo sản phẩm. Mỗi đoạn nói một ý ngắn, chữ trên hình chỉ là con số của ý đó. Thương hiệu thật: chỉ dùng ở máy, không đưa lên chỗ công khai khi chưa có quyền.

### SkyReel làm video BĐS thế nào (giải thích, isometric)

- **v1 bị chê:** giọng nữ thiếu năng lượng, ngắt quãng ở chỗ chuyển cảnh. Đổi sang VieNeu giọng nam trẻ, mỗi đoạn đọc liền một hơi thì được duyệt.

- **Mạch 8 đoạn** (`mo, skill, anh, bay, noi, so, xuat, ket`): mở bằng nỗi đau ("ghép thành video lại chán như trình chiếu"), giới thiệu, ba bước có đánh số bằng lời, nguyên tắc số liệu không để AI bịa, duyệt kịch bản trước khi tạo hình, kết bằng lời mời bình luận dự án.
- **Giọng đã duyệt:** Adam bựa, tempo 1.02, sectionGap 0.32, music 0.4, takes 4 (đọc 4 lần rồi chọn bản tốt nhất), đọc "SkyReel" thành "Xờ-cai Rin". Tất cả đã lưu ở `engine/phong-cach/skill-bds.json`.
- **Bài học:** 91 giây là trần cho video giới thiệu skill. Anh chê dài thì cắt đoạn giữa trước, giữ mở và kết.

### Lãi vay mua nhà (giải thích, isometric, không lời)

- Một sân khấu, máy quay đi theo đường nối các bệ: đồng xu là tiền, cột là tiền trả theo năm. Spec có `captions, shots, wires, flows, objects, tags`.
- **Bài học:** không lời thì chú thích trên hình phải tự kể đủ chuyện. 31 giây vừa với một câu hỏi.

### Hiệu ứng vệ tinh (Đà Nẵng, sông Hàn)

| Số | Hiệu ứng | Dùng khi |
|---|---|---|
| 1 | Từ vũ trụ xuống | Mở video, cho người xem biết dự án nằm ở đâu |
| 2 | Thay đổi từng năm 2017 đến 2026 | Kể khu vực phát triển nhanh |
| 3 | Ngày sang đêm | Khoe khu sống về đêm, lên đèn |
| 4 | Quét radar | Nhấn vào một điểm, tạo cảm giác "phát hiện" |
| 5 | Cắt khối đất | **Bỏ**, không dùng nữa |
| 6 | Vòng 5, 10, 15 phút | Bán kính tiện ích, thời gian di chuyển |
| 7 | Đường ra sân bay, đếm km | Kết nối giao thông |
| 8 | Đất trống mọc thành phố | Tiềm năng tương lai |
| 9 | Nắng, mưa, cầu vồng | Chuyển cảnh, tạo không khí |
| 10 | So sánh hai khu | **Bỏ**, không dùng nữa |

- **Bài học:** ảnh vệ tinh 10 m bị mờ khi máy quay xuống thấp: vẽ thêm lớp đường nét từ dữ liệu mở thì rõ. Nhãn ở mép phải tự lùi vào trong màn hình. Mỗi hiệu ứng dài 6 giây, đủ để ghép làm đoạn mở hoặc đoạn chuyển trong video BĐS dài hơn. Chỉ giữ cảnh vệ tinh, không nối thêm đoạn thẻ ảnh phía sau (anh đã bỏ đoạn đó).

### Đã bỏ: Peninsula (2 bản) và ghép vệ tinh với clip Kling

Anh đánh giá là sản phẩm train lỗi, đã xoá. Không dựng lại kiểu căn hộ thẻ ảnh sau vệ tinh, kiểu bay 2.5D qua ảnh phòng, hay kiểu nối zoom vệ tinh vào clip AI theo cách đã làm, trừ khi anh yêu cầu lại.

## Quy luật chung rút từ các mẫu

1. **Mở bằng câu hỏi hoặc nỗi đau**, trong 3 giây đầu. Mẫu nào có lời cũng làm vậy.
2. **Kết bằng câu hỏi** để người xem bình luận ("bạn chọn biệt thự trên không hay nhà dưới đất?", "thích màu nào?").
3. **Một đoạn lời làm một việc**: một chuyển động máy quay, hoặc một con số, hoặc một tính năng. Đặt `id` cho đoạn theo nội dung (`gia`, `pin`, `duong`) để canh hình theo tiếng.
4. **Số đọc bằng chữ, hiện bằng số.** Số lấy từ dữ liệu anh gửi, không bịa.
5. **Giọng:** nam Adam bựa cho BĐS và giải thích; nữ Ngọc Huyền cho sản phẩm. Tempo 1.02 đến 1.06, nghỉ giữa đoạn 0.32 đến 0.35 giây, nhạc nền 0.4 đến 0.42.
6. **Độ dài:** hiệu ứng 6 s, sản phẩm khoảng 30 s, căn hộ 22 đến 24 s, BĐS kể chuyện khoảng 60 s, giới thiệu skill tối đa 90 s.
7. **Dọc 1080x1920** cho mọi mẫu.

## Còn chưa biết (giả định, chưa kiểm)

- Video nào được xem nhiều hơn khi đăng thật: chưa đăng mẫu nào, chưa có số liệu.
- Anh chưa nhận xét riêng bản `vay-mua-nha` và hiệu ứng vệ tinh 1 đến 4, 6 đến 9.
- Số phút trong kiểu 6 (vòng phút) là ước tính, chưa đối chiếu với đi thực tế.
