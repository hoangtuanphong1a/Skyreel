# Tổng hợp 7 mẫu motionsites — nền tảng nghiên cứu video BĐS

Tất cả là mẫu của motionsites.ai: **chỉ để học kỹ thuật, không dùng lại ảnh/video**. Cập nhật 2026-12-22.

## Bảng mẫu

| Mẫu | Prompt | Bản dựng lại | Kiểu chuyển cảnh | Dùng cho video BĐS kiểu nào |
|---|---|---|---|---|
| [halden-peaks](halden-peaks/PHAN-TICH.md) | Có (user dán) | Có, **đã chạy thử trên trình duyệt** | 7 ảnh mốc + 5 clip khung đầu/cuối, bay liền mạch ngoài → sảnh → leo mặt tiền → sân thượng | **Chung cư cao tầng**: toàn cảnh → sảnh → tầng cao → tiện ích |
| [villa-tour](villa-tour/PHAN-TICH.md) (Fjordlund) | Không (trả phí) | Không | Trên cao chọn căn → hạ xuống mặt đường → đi tới nhà → xuyên cửa vào trong | **Khu đô thị / nhà phố / biệt thự**: tổng thể → chọn lô → vào nhà. Gần nhất với kiểu MapTake |
| [cabin-tour](cabin-tour/PHAN-TICH.md) (Deepfrost) | Không (trả phí) | Không | Chữ tên sau nhà → xuyên kính vào trong → đi giữa các phòng, có đi ngược | **Căn mẫu / homestay / villa nghỉ dưỡng**: từng phòng một thẻ |
| [construction-firm](construction-firm/PHAN-TICH.md) (Nordhaven) | Không (trả phí) | Không | Một cú máy: đất trống → cẩu → toà nhà mọc → hoàn thiện → bay vào | **Tiến độ xây dựng / mở bán sớm** |
| [cliff-house-build](cliff-house-build/PHAN-TICH.md) (Saltline) | Có | Có, chưa chạy trên trình duyệt | Một clip: phác thảo chì → công trình hoàn thiện, rồi dời sang bên chừa chỗ chữ | **"Từ ý tưởng đến hiện thực"** cho chủ đầu tư |
| [lumen-roof-hero](lumen-roof-hero/PHAN-TICH.md) | Có | Có, chưa chạy trên trình duyệt | Không clip AI: 2 ảnh ngày/đêm, sương che lúc đổi ảnh | **Ngày ↔ đêm** khi chỉ có ảnh tĩnh, không muốn AI vẽ thêm |
| [bakery-tour](bakery-tour/PHAN-TICH.md) | Có, nhưng là prompt "Volta Haus" (khác video) | Có (theo Volta Haus), chưa chạy trên trình duyệt | Nhìn từ trên → nhà búp bê bỏ mái → hạ vào từng phòng, bản đồ nhỏ, chấm thông tin | **Mặt bằng căn hộ**: từ mặt bằng đi vào từng phòng |

Mỗi thư mục có `frames.jpg`: 9 khung chia đều từ video xem trước của motionsites.

## Kỹ thuật chung rút ra

1. **Ảnh mốc + clip khung đầu/cuối.** Sáu trên bảy mẫu dùng cách này (trừ lumen-roof). Khung cuối clip trước = khung đầu clip sau.
2. **Cân tốc độ cuối clip.** Clip AI tự chậm về 0 ở cuối → khựng ở mối nối. Bakery dùng bảng 17 điểm mỗi clip; Halden đo được ~9 khung cuối gần đứng yên.
3. **Bỏ khung lặp.** Clip AI lặp 1 khung mỗi giây (bakery liệt kê số khung cụ thể) → phải bỏ, không thì giật.
4. **Che đoạn phi lý.** Xuyên cửa, xuyên trần, đổi ngày/đêm: che bằng nhoè chuyển động hoặc lớp phủ (sương).
5. **Số liệu, nhãn, tên phòng phủ bằng code**, ghim vào toạ độ trong ảnh, chỉ hiện khi camera chậm.
6. **Chữ tên dự án làm vật thể trong cảnh** (sau nhà, bị phá, được xếp lại) để mở/chuyển đoạn.

## Năm kiểu video BĐS có sẵn khuôn

| Kiểu | Mẫu tham khảo | Ảnh khách cần gửi |
|---|---|---|
| Tổng thể → chọn lô → vào nhà | villa-tour (+ cảnh vệ tinh kiểu MapTake) | Phối cảnh tổng thể, mặt tiền căn, nội thất |
| Chung cư: ngoài → sảnh → tầng cao → tiện ích | halden-peaks | Toàn cảnh, sảnh, căn hộ, tiện ích |
| Mặt bằng căn hộ → từng phòng | bakery-tour | Mặt bằng (hoặc 3D bỏ trần), ảnh từng phòng |
| Tiến độ / từ phác thảo đến hoàn thiện | construction-firm, cliff-house-build | Phối cảnh hoàn thiện (+ ảnh đất hiện trạng) |
| Ngày ↔ đêm, chỉ ảnh tĩnh | lumen-roof-hero | 2 ảnh cùng góc: ngày và đêm |

## Còn thiếu

- 3 mẫu trả phí chỉ phân tích từ video; muốn chi tiết kỹ thuật phải mua gói motionsites.
- 3 bản dựng lại (cliff, lumen, bakery) mới kiểm cú pháp, chưa chạy trên trình duyệt.

## Đối thủ

- [doi-thu/app-edit-nhan-ban.md](doi-thu/app-edit-nhan-ban.md): app tự edit + nhân bản video quay thật (ngách review sản phẩm). Đáng học: bảng tự kiểm tra, nhân bản cho 3 nền tảng, kiểu dựng có tên.
- [doi-thu/maptake.md](doi-thu/maptake.md): editor video bản đồ của người anh, đã có 6 format BĐS (vị trí, đi bộ, lái xe, lô đất, flagship). Không tạo hình; SkyReel lấp phần bên trong dự án từ ảnh đối tác.
- [ptfilm-long-thanh/PHAN-TICH.md](ptfilm-long-thanh/PHAN-TICH.md): video bản đồ sân bay Long Thành (Google Earth + AE), user đánh giá nguồn chất lượng. Mẫu cho đoạn "ngoài": khu đất tô màu bám đất, thẻ số liệu đỏ, máy bay/xe chạy, mở bằng xuyên mây, kết góc xiên 3D.
