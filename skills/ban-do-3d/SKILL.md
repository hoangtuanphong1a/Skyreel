---
name: ban-do-3d
description: Quy trình trọn vẹn làm video dọc từ bản đồ vệ tinh cho dự án bất động sản, từ xin thông tin, chọn kiểu, tải dữ liệu, dựng thành phố và nhà 3D, giọng đọc tới giao file. Dùng khi người dùng muốn video vị trí dự án, video vệ tinh, bản đồ 3D, bay từ vệ tinh xuống khu đất, hoặc muốn thêm kiểu bản đồ mới.
---

# Video bản đồ vệ tinh

Kết quả: MP4 1080x1920, khoảng 60 giây, có giọng đọc. Mẫu chạy được: `engine/samples/savila/` (user khen; `savila-v1.mp4` dựng bằng ngôi nhà cũ, code ngôi nhà đã nâng sau đó và chưa dựng lại video). Nghiên cứu đầy đủ (nguồn ảnh, luật, kiểu): `research/ban-do-ve-tinh/NGHIEN-CUU.md`.

## 1. Xin thông tin thật, chưa làm video vội

User muốn dùng dự án có thật và không muốn các video lặp nhau. Thiếu mục bắt buộc thì hỏi, không tự bịa.

Bắt buộc:
- Tên dự án, ghim bản đồ đúng khu đất.
- Số liệu được phép nói: số căn, số tầng, diện tích, giá kèm ngày, bàn giao, pháp lý. Mỗi số ghi rõ nguồn. Không lấy số từ video của người khác.
- Xác nhận được dùng hình và logo cho quảng cáo.

Cần để nhà trông thật: 3 đến 5 phối cảnh nhiều góc, mặt bằng tầng. Đất nền thì cần mặt bằng 1/500 và bảng hàng. Có flycam thì xin luôn.

## 2. Chọn kiểu

| Kiểu | Hợp với | Tình trạng |
|---|---|---|
| 1. Bay xuống thành phố 3D | Căn hộ, nhà phố trong đô thị | Có code, mẫu `savila` |
| 2. Dòng thời gian cùng một chỗ | Khu đang lên | Có code: kiểu hình `ve-tinh`, `kieu: 2` |
| 3. Vòng 5, 10, 15 phút | Căn hộ gia đình | Có code: `ve-tinh`, `kieu: 6` |
| 4. Bám tuyến đường | Đất ven, gần sân bay | Có code: `ve-tinh`, `kieu: 7` |
| 5. Địa hình núi, hồ, biển | Nghỉ dưỡng | Có núi thật trong `ve-tinh`, chưa có video riêng |
| 6. Sa bàn trắng, khu đất nổi màu | Cao cấp, tối giản | Chưa thử |
| 7. Phân lô sáng theo giá | Đất nền, biệt thự | Chưa thử |
| 8. Thành phố đêm | Trung tâm, ven sông | Có code: `ve-tinh`, `kieu: 3` |
| 9. Vệ tinh nối flycam hoặc phối cảnh | Dự án đã có hình thật | Chưa thử |
| 10. Từ vũ trụ lao xuống | Mở đầu mọi video vị trí | Có code: `ve-tinh`, `kieu: 1` |
| 11. Quét radar công nghệ | Nói về vị trí, bán kính | Có code: `ve-tinh`, `kieu: 4` |
| 12. Khối đất 3D cắt rời, nền trắng | Tổng quan khu vực, tối giản | Có code: `ve-tinh`, `kieu: 5` |
| 13. Từ đất trống mọc lên thành phố | Khu đô thị mới | Có code: `ve-tinh`, `kieu: 8` |
| 14. Nắng, mây, mưa, cầu vồng | Video tạo cảm xúc | Có code: `ve-tinh`, `kieu: 9` |
| 15. So sánh hai khu | Không dùng | User không đánh giá cao (2026-12-24), đừng làm và đừng gợi ý lại |
| 16. Thành phố gạch đồ chơi | Không dùng | User bỏ (2026-12-24): sai tiêu chí "video triệu đô", đừng làm và đừng gợi ý lại |
| 17. Sách giấy nổi | Không dùng | User bỏ (2026-12-24): sai tiêu chí "video triệu đô", đừng làm và đừng gợi ý lại |
| 18. Tranh màu nước | Nhẹ nhàng, nghỉ dưỡng | Có code: `ban-do-nghe-thuat`, `canh: mau-nuoc` |
| 19. Hành tinh tí hon | Mở đầu gây tò mò | Có code: `ban-do-nghe-thuat`, `canh: hanh-tinh` |
| 20. Bản đồ mạ vàng | Dự án cao cấp | Có code: `ban-do-nghe-thuat`, `canh: ma-vang` |

**Tiêu chí của user là "video triệu đô":** hình phải sang, đắt tiền, hợp bất động sản cao cấp. Không làm kiểu đồ chơi, thủ công, hoạt hình trẻ con.

Chọn theo điểm mạnh nhất của dự án. Hai video liền nhau phải khác ít nhất ba thứ: kiểu chính, cảnh mở đầu, bảng màu, cách máy quay đi, câu mở lời. Ghi lựa chọn vào `docs/NHAT-KY.md` để lần sau tránh trùng.

Kiểu "chưa có code" thì phải viết thêm vào `engine/styles/`, và nói trước với user là kiểu mới.

## 3. Nguồn ảnh

- Dùng: Copernicus Sentinel-2 (10 m, có ảnh cũ từ 2017), Copernicus DEM 30 m cho độ cao, Overture Maps cho nhà, đường, sông. Flycam của dự án nếu có quyền.
- Không dùng Google Earth, Earth Studio, Google 3D Tiles cho video bán bất động sản: điều khoản của Google không cho.
- Esri và Mapbox: điều khoản không nói rõ cho video quảng cáo. Chưa hỏi được thì không dùng cho video giao khách. `engine/satellite.mjs` lấy ảnh Esri nên cũng theo luật này.
- Dòng ghi nguồn (`source` trong spec): "Contains modified Copernicus Sentinel data <năm ảnh> · © OpenStreetMap contributors, Overture Maps · Toà nhà: mô hình minh hoạ".

## 4. Các bước dựng (kiểu 1)

Mỗi dự án một thư mục `engine/samples/<tên>/`.

```bash
pip install pyarrow shapely rasterio networkx pillow requests numpy soundfile
python engine/ban-do.py engine/samples/<tên>        # cần ban-do.json; ra du-lieu.js, ve-tinh.jpg, số km
python engine/am-thanh.py engine/samples/<tên>      # cần loi-doc.json và spec.json tối thiểu {"style":"ban-do-3d","fps":30}
# điền spec.json: máy quay, nhãn, chữ, bảng giá
python engine/hieu-ung.py engine/samples/<tên>      # tiếng gió, tiếng bật
node engine/anh-tinh.mjs --spec engine/samples/<tên>/spec.json --out <thư mục tạm> 3 sala.2 len.1+2 33.5
node engine/render.mjs --spec engine/samples/<tên>/spec.json --out engine/samples/<tên>/<tên>-v1.mp4
```

1. **Dữ liệu.** `ban-do.json` theo mẫu `savila`. Ô ảnh phải đúng vùng: TP.HCM là `48/P/XS`, Đà Lạt là `49/P/BP`. Xem `ve-tinh.jpg` có mây che khu đất không.
2. **Lời đọc.** Theo skill `giong-doc`, mặc định `Adam bựa`.
3. **spec.json.** Cú pháp ở đầu `engine/styles/ban-do-3d/compose.html`. Đặt mốc theo lời (`"len.2+1.4"`) để đổi giọng thì hình tự khớp.
4. **Toà nhà.** Code hiện chỉ có dáng Savila (đế 3 tầng, một tầng vườn, hai tháp 7 tầng). Dự án khác thì sửa phần "toà nhà của dự án" trong `compose.html` theo phối cảnh.
5. **Tiếng.** Chạy lại `am-thanh.py` thì chạy lại `hieu-ung.py` đúng một lần.
6. **Duyệt ảnh tĩnh** bằng `anh-tinh.mjs`, ít nhất một mốc mỗi đoạn. Soi: nhãn bị cắt mép, chữ đè nhau, nhà ra ngoài khung, mây, màu đêm. Dự án mới thì gửi user duyệt dáng nhà và màu trước khi render.
7. **Render.** Máy có card đồ hoạ (kể cả card tích hợp) thì dùng `node engine/render-gpu.mjs --job engine/samples/<tên> --out <file.mp4>`: video 46 giây mất hơn 2 phút trên Intel Iris Xe. Khách làm trên web cũng render theo cách này ngay trong trình duyệt (`engine/trinh-duyet/render.js`). Không có card đồ hoạ thì khoảng 1 đến 1,5 khung mỗi giây với 3 phần chạy song song. Chia bằng `--from/--to`, mỗi phần một `--out`, rồi ghép bằng ffmpeg.
8. **Kiểm file cuối:** độ dài, đủ khung, không có đoạn đứng hình, không giật ở chỗ ghép, máy nghe lại lời đọc.

## Video ngắn 6 giây, không giọng (kiểu hình `ve-tinh`)

Mẫu: `engine/samples/ve-tinh/` (kiểu 1 đến 5) và `engine/samples/ve-tinh-2/` (kiểu 6 đến 10, dùng chung ảnh với bộ đầu), mười video cùng ở cửa sông Hàn, Đà Nẵng, mỗi thư mục con một kiểu. User muốn "nhiều kiểu" nghĩa là nhiều cách thể hiện ở cùng một chỗ, không phải nhiều địa điểm.

```bash
pip install opencv-python scipy
python engine/ban-do.py engine/samples/<tên>         # như kiểu 1; thêm "nhaDay" để lấy dày nhà và đường khi máy quay ở cao
python engine/anh-ve-tinh.py engine/samples/<tên>    # ảnh miền, tỉnh, độ cao, ảnh từng năm, cân màu, mặt nạ nước
python engine/duong-di.py engine/samples/<tên>       # chỉ kiểu 6, 7, 10: số phút và tuyến đường; cần "di" trong ban-do.json
python engine/nhac-nen.py engine/samples/<tên>/<kiểu> 7 && python engine/hieu-ung.py engine/samples/<tên>/<kiểu>
node engine/anh-tinh.mjs --spec engine/samples/<tên>/<kiểu>/spec.json --out <thư mục tạm> 0.5 2 4 5.8
node engine/render.mjs --spec engine/samples/<tên>/<kiểu>/spec.json --out <file.mp4>
```

- Cú pháp spec ở đầu `engine/styles/ve-tinh/compose.html`, cảnh 3D ở `canh.js`. `nhac-nen.py` rồi `hieu-ung.py`, đúng thứ tự, mỗi thứ một lần.
- **Ô ảnh phải phủ đủ vùng.** Đà Nẵng dùng `48/P/ZC`; ô `49/P/BT` thiếu 22% phía tây.
- **Đổi năm không nháy màu:** `anh-ve-tinh.py` kéo màu mọi năm về một năm chuẩn và tô lại nước. Xem `goc-nam/`, chọn ảnh ít mây bằng `anhNam.chon`. Vì vậy dòng nguồn phải ghi "đã cân màu".
- **Cảnh thấy cả nước phải có nhãn Quần đảo Hoàng Sa và Quần đảo Trường Sa (Việt Nam).** Kiểu 1 tự thêm, đừng bỏ.
- Dòng nguồn thêm "ESA WorldCover · Copernicus DEM", kiểu 1 thêm "NASA".
- Mái nhà lấy màu thẳng từ ảnh vệ tinh nên khối nhà ăn vào nền. Nhà thiếu chiều cao thì đoán theo diện tích, nên luôn ghi "Nhà: mô hình minh hoạ".
- **Số phút là ước tính.** `duong-di.py` đi theo mạng đường thật nhưng tốc độ là con số đoán, không xét đường một chiều và kẹt xe. Luôn ghi dòng "Thời gian ước tính theo đường bộ, chưa tính kẹt xe". Dự án thật thì đi thử hoặc đối chiếu bản đồ chỉ đường trước khi đăng.
- Kiểu 10 lấy số từ `duong-di.js` chép tay vào `the`; đổi điểm thì sửa cả hai. Ô xanh là bên gần hơn.
- Kiểu 9 phải ghi "Mây mưa: mô phỏng".
- Mẫu ở TP. Hồ Chí Minh: `engine/samples/ve-tinh-hcm/` (ô ảnh `48/P/XS`). Kênh hẹp hiện màu đen thì thêm `"nuocThem": 15000`. Toà tháp nổi tiếng chỉ là khối hộp hoặc sai chiều cao thì dựng lại dáng như `thap.py` trong thư mục đó, chạy sau `ban-do.py`.
- Đổi chỗ khác: đổi `ban-do.json`, chạy lại hai lệnh dữ liệu, sửa `tam`, `anh`, `tinh`, `vung`, điểm máy quay và nhãn trong spec.

## Video 6 giây kiểu nghệ thuật (kiểu hình `ban-do-nghe-thuat`)

Cùng dữ liệu thật nhưng vẽ lại bằng chất liệu khác, nên không giống ảnh vệ tinh. Mẫu: `engine/samples/ve-tinh-3/` (thư mục 11 đến 15). Mỗi cảnh là một file `.js` trong `engine/styles/ban-do-nghe-thuat/`, phần chung ở `chung.js`.

- Dữ liệu cần: `du-lieu.js` và `nuoc.png`, làm bằng hai lệnh dữ liệu ở mục trên. Nhạc, ảnh tĩnh, render dùng đúng các lệnh ở mục trên.
- Đổi chỗ: đổi `map.data`, `map.nuoc`, `tam`. Sách nổi thì đặt `tam` cho gáy sách trùng dòng sông. Cầu Rồng và chữ trên bìa đang viết thẳng trong `sach.js`, thành phố khác phải sửa.
- Mạ vàng ở nơi có tháp rất cao: thêm `xa`, `nhinCao`, `caoNha` vào spec để tháp không vượt khung (xem `ve-tinh-hcm/15-ma-vang`).
- Thuyền trong tranh màu nước đặt bằng `thuyen: [[n, vị trí ngang 0..1]]`; máy tự tìm mặt nước.
- Chiều cao nhà đã phóng lên cho dễ thấy, nên dòng nguồn phải ghi "minh hoạ".
- Thêm chất liệu mới: thêm một file cảnh, không chép lại cảnh cũ rồi đổi màu. User muốn mỗi video một phong cách khác hẳn.

## Nhịp của mẫu Savila

Vệ tinh toàn thành phố, vùng tô sáng có tên, khu đất sáng lên, toà nhà mọc, đường vào trung tâm, cảnh đêm nói số căn, nhấc tầng khoe tiện ích, bảng giá, câu hỏi kết. Máy quay luôn trôi, không cắt cảnh. Đây là nhịp của kiểu 1, đừng chép nguyên cho mọi dự án.

## Làm nhà trông thật

Ngôi nhà Savila đã được nâng ngày 2026-12-24 trong `compose.html`. Dùng lại các vật liệu có sẵn, đừng quay về màu phẳng:

| Hàm | Cho cái gì |
|---|---|
| `glassMat(màu khung, {H, R, D, M, L, C, O, P, T})` | Kính: phản chiếu trời, phòng có chiều sâu phía sau, rèm. `H` cao tầng, `R` rộng phòng, `M` rộng ô kính, `L` tỉ lệ phòng bật đèn, `C` tỉ lệ có rèm, `O` độ lùi dưới ban công, `P` độ sáng đèn, `T` màu kính |
| `stoneMat(màu, rộng tấm, cao tấm, sáng đêm)` | Đá ốp có đường ghép và vân |
| `woodMat`, `waterMat`, `bronze`, `terra`, `led`, `rail` | Sàn gỗ, hồ bơi, lam đồng, lam gốm, dải đèn, lan can kính |
| `ring`, `along`, `slab`, `wall`, `box`, `inst` | Viền, thanh đứng dọc chu vi, sàn, vách, khối, khối lặp |

Nguyên tắc:

1. Mặt tiền không đều. Chia tháp thành trụ đá suốt chiều cao, khối kính nhô ra (`GA`, `PI` là vị trí tính bằng mét), phần còn lại là ban công thụt vào.
2. Đèn đêm thưa: căn hộ khoảng 0,3 đến 0,4, khối thương mại khoảng 0,9. Đường sáng theo từng cột đèn, không phủ cam cả mặt đường.
3. Đất trống giảm màu, nắng ấm, bớt ánh sáng đều để bóng rõ.
4. Mỗi tầng phải có nắp, vì lúc nhà đang mọc hoặc đang nhấc nóc sẽ nhìn thấy bên trong.
5. Đổi vật liệu xong phải chụp cả ngày, đêm, lúc nhà mọc và lúc nhấc tầng. Ban đêm xem thêm nhà phố xung quanh có bị tối đen không.

6. Trời sáng sang tối là một khoảnh khắc đáng khoe: đặt `sky` để trời tối trong 3 đến 4 giây khi máy quay đang đứng gần toà nhà, không phải lúc đang nhìn bản đồ. `night` 0,5 là hoàng hôn.
7. Lên đèn theo thứ tự: cửa hàng, đèn đường, rồi từng phòng lệch nhau. Trong `glassMat`, `W` là lúc bắt đầu bật, `V` là độ lệch giữa các phòng. Đèn ở xa tự mờ đi để không tranh với toà nhà.
8. Chiều sâu: bóng khe kẽ (`shade3`, chỉ chạy khi máy quay gần), sương mờ phía xa, cây ở gần làm lớp trước, quầng sáng nhẹ quanh đèn.

Vật liệu chỉ làm nhà bớt giả. Muốn giống đúng dự án thì phải có phối cảnh. Có phối cảnh thật thì chèn vào đoạn khoe toà nhà và tiện ích. Luật "không vẽ nhà bằng code" của `video-bds` được miễn cho skill này (user duyệt 2026-12-24).

## Lỗi đã gặp

- Mặt đất đè lên nhà: vật liệu mặt đất để `transparent: false` với CustomBlending.
- Trang treo khi vẽ mặt đất: làm nhoè canvas một lần cho cả lớp, đừng làm từng nét.
- `rasterio` lỗi chứng chỉ khi đọc ảnh từ mạng: tải `TCI.tif` về trước rồi dùng `"file"` trong `ban-do.json`.
- Kiểu 2: ảnh cũ có thể thiếu một góc do vệ tinh chụp lệch dải, và màu hai năm khác nhau. Chọn ảnh phủ kín, cùng mùa, rồi cân màu.
- Kiểu 5: phóng độ cao khoảng 2 đến 4 lần là đẹp, quá tay thì núi thành gai nhọn.

## Bắt buộc

- Giữ dòng ghi nguồn và chữ "mô hình minh hoạ".
- Cảnh thấy cả nước thì phải có Hoàng Sa và Trường Sa. An toàn nhất là mở đầu từ tầm tỉnh hoặc thành phố.
- Quãng đường của `ban-do.py` không xét đường một chiều, chỉ nói "khoảng".
- Giá tính ví dụ thì ghi rõ là ví dụ.
- Dịch vụ tính phí (mua ảnh vệ tinh, clip AI): hỏi user trước.
- Chưa chạy thử dựng hình kiểu này trên Windows. Lần đầu chạy thì ghi kết quả vào nhật ký.
