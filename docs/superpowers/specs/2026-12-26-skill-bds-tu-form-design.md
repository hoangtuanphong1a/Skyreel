# Skill BĐS trên web: khách chọn kiểu, điền prompt mẫu, kèm ảnh, ra video

> Ngày 2026-12-26. Trạng thái: chờ anh duyệt.

## Ý định

Hiện tại web SkyReel chỉ làm được một kiểu video là căn hộ (`can-ho`). Khách phải gõ đúng khuôn "Nhãn: giá trị", gõ sai là báo lỗi. Trong khi đó các video anh làm bằng Claude trong `engine/samples/` đẹp hơn nhiều, nhất là Savila trên bản đồ 3D (đã duyệt, anh đánh giá rất cao). Các kiểu đó web chưa gọi được.

Anh muốn khách tự làm video theo ý mình, chất lượng ít nhất phải hơn hiện tại. Khách không cần làm ra y hệt mẫu. Cách làm anh chốt: khách vào trang skill, chọn một skill, sửa prompt mẫu của skill đó, kèm ảnh, rồi bấm dựng video. **Không dùng AI viết kịch bản**, nên không tốn phí API cho mỗi video.

## Mục tiêu

1. Có skill **Bản đồ 3D chung cư**. Khách điền thông tin dự án chung cư cao tầng, nhận một video dọc 1080x1920 có giọng đọc. Mạch phim, chuyển động máy quay và chất lượng sát Savila.
2. Có skill **Hiệu ứng vệ tinh**. Khách chấm một điểm và chọn một kiểu hiệu ứng đã có code, nhận video 6 giây không lời, có nhạc.
3. Skill **Căn hộ** giữ nguyên như hiện có, chỉ đưa vào cùng danh sách skill.
4. Ảnh khách kèm được chèn vào đúng đoạn của video bản đồ 3D.

## Không làm trong đợt này

- Skill sản phẩm (bàn chải, dựng Blender) và skill isometric giải thích. Mỗi video loại này phải tự tay dựng sân khấu riêng, form không thay được.
- Đất nền, nhà phố, biệt thự. Đợt này chỉ làm chung cư cao tầng.
- Khách tự sắp thứ tự đoạn (cách 2) hay chọn mạch biến thể (cách 3). Làm sau, khi khuôn đầu chạy ổn.
- Nâng cấp hình của skill căn hộ.
- Deploy. Chỉ chạy local (luật chung của dự án: chỉ deploy khi anh bảo).

## Điều phải tránh (làm xong mà dính thì coi như hỏng)

- **Bịa số.** Video chỉ được nói số khách điền. Dòng nào khách bỏ trống thì đoạn đó biến mất, không tự điền số.
- **Đưa số phút đi xe như số chính xác.** Luôn ghi "khoảng" trong lời và dòng "Thời gian ước tính theo đường bộ, chưa tính kẹt xe" trên hình.
- **Hình rẻ tiền.** Tiêu chí của anh là "video triệu đô". Toà nhà không được trông như đồ chơi, chữ không được đè nhau hay tràn mép.
- **Dùng ảnh Esri, Mapbox hay Google** cho video giao khách, đúng như skill `ban-do-3d` quy định. Các nguồn mở đang dùng trong engine vẫn dùng được: Copernicus Sentinel-2, Copernicus DEM, ESA WorldCover, Overture Maps, ảnh Blue Marble của NASA (kiểu 1). Mỗi nguồn phải có tên trong dòng ghi nguồn.
- **Mất dòng ghi nguồn** hoặc chữ "mô hình minh hoạ".

## Ràng buộc

- Server đọc prompt bằng code thường, giống `server/src/modules/video-jobs/prompt-parser.ts` hiện nay. Không gọi Anthropic API. `ClaudeAgent` giữ nguyên trạng thái tắt.
- Engine đã có và phải dùng lại:
  - `engine/ban-do.py`: tải nhà, đường, sông, ảnh vệ tinh, ra `du-lieu.js` và `ve-tinh.jpg`.
  - `engine/duong-di.py`: tính km và phút tới các điểm đến.
  - `engine/anh-ve-tinh.py`: các lớp ảnh cho kiểu `ve-tinh`.
  - `engine/am-thanh.py`: giọng VieNeu chạy trên máy, có dò mốc từng từ, ghi `sections` vào spec.
  - `engine/hieu-ung.py`, `engine/nhac-nen.py`: tiếng gió, tiếng bật, nhạc nền.
  - `engine/render.mjs`: render spec ra MP4.
- Giọng mặc định là "Adam bựa", tempo 1.02, theo skill `giong-doc` và phong cách đã duyệt.
- Render trên CPU khoảng 1 đến 1,5 khung mỗi giây với 3 phần chạy song song. Một video 60 giây ở 30 fps mất cỡ 20 đến 30 phút, chưa kể tải dữ liệu bản đồ. Trang job phải hiện tiến độ thật, không đứng ở một con số.
- Spec ghi thời gian theo đoạn lời (ví dụ `"len.2+1.4"`), nên độ dài giọng đổi thì hình tự khớp. Khuôn phải giữ cách ghi này.
- Toà nhà trong `engine/styles/ban-do-3d/compose.html` hiện chỉ có dáng Savila: đế 3 tầng, một tầng vườn, hai tháp 7 tầng.
- `server/src/modules/video-jobs/video-jobs.service.ts` hiện gọi `engine/satellite.mjs` (ảnh Esri) cho skill căn hộ. Skill mới không dùng đường này.

## Các cách đã cân nhắc

1. **Một khuôn cố định, đoạn trống tự bỏ.** Mạch theo Savila, camera đặt theo vị trí lô đất, mốc bám lời đọc. Giữ được chất lượng của bản đã duyệt, làm nhanh, ít lỗi. Đổi lại, mọi video cùng một mạch.
2. **Khối cảnh, khách tự sắp thứ tự.** Tùy ý hơn, nhưng chuyển cảnh giữa hai khối bất kỳ khó đẹp, công làm gấp khoảng 2 lần, dễ ra video rời rạc.
3. **Vài khuôn biến thể** (ví dụ mạch "bay đêm", mạch "nhấn mạnh đường đi"). Khách chọn mạch, server điền như cách 1.

**Anh chọn cách 1**, để nhanh có video tốt hơn hiện tại. Cách 3 làm sau, khi khuôn đầu đã chạy ổn.

## Những gì anh đã quyết

### Luồng của khách

1. Khách vào trang skill và chọn một trong ba skill: Bản đồ 3D chung cư, Hiệu ứng vệ tinh, Căn hộ.
2. Ô prompt tự điền sẵn prompt mẫu của skill vừa chọn. Khách chỉ sửa giá trị. Vị trí thì chấm trên bản đồ, không cần gõ tọa độ (ô chọn vị trí trên trang chủ đã có, dùng lại).
3. Khách kèm ảnh.
4. Server đọc prompt bằng code, lắp vào khuôn của skill, tự lấy dữ liệu bản đồ và đường đi, tạo lời đọc từ câu mẫu.
5. **Duyệt ảnh tĩnh trước khi render** (anh quyết, áp cho skill bản đồ 3D). Server chụp vài ảnh tĩnh của video, ít nhất một ảnh mỗi đoạn, bằng `engine/anh-tinh.mjs`. Job dừng ở trạng thái chờ duyệt. Trang job hiện các ảnh đó cho khách soi dáng nhà, chữ, đường đi, rồi khách bấm "Duyệt, render video" thì mới render 20 đến 30 phút.

Phần em (Claude) tự quyết trong bước duyệt, anh muốn khác thì sửa:
- Trang job còn cho nghe thử lời đọc (`giong.wav`), vì lời đọc đã có từ bước 4.
- Khách không ưng thì bấm "Sửa prompt". Web đưa khách về ô soạn với prompt cũ và ảnh cũ để sửa, rồi tạo job mới. Dữ liệu bản đồ đã tải lưu theo tọa độ để lần sau dùng lại, không tải lại.
- Khách chưa bị trừ lượt hay credit cho tới khi bấm duyệt.
- Skill hiệu ứng vệ tinh không có bước duyệt. Video chỉ 6 giây, render vài phút, nên chạy thẳng.

### Skill Bản đồ 3D chung cư

**Mạch cố định, theo thứ tự.** Đoạn nào thiếu dữ liệu thì tự bỏ.

| Đoạn | Nội dung | Cần dữ liệu | Bỏ khi |
|---|---|---|---|
| `mo` | Bay từ trên cao xuống thành phố, gọi tên khu vực | Tọa độ, tên khu (nếu có) | Không bao giờ |
| `dat` | Lô đất sáng lên, gọi tên dự án | Tên dự án | Không bao giờ |
| `toa` | Toà nhà mọc lên từng tầng. Trời tối, các phòng lên đèn. Nói số toà, số tầng, số căn | Số toà, số tầng; số căn không bắt buộc | Không bao giờ (mặc định 1 toà nếu khách không ghi) |
| `anh` | Chèn ảnh phối cảnh | Ảnh có vai trò phối cảnh | Không có ảnh phối cảnh |
| `duong` | Vẽ dần đường tới từng điểm đến, kèm km và "khoảng ... phút" | Điểm đến | Không có điểm đến |
| `tien` | Nhấc tầng toà nhà xem bên trong, chèn ảnh tiện ích, đọc tiện ích | Tiện ích hoặc ảnh tiện ích | Không có cả hai |
| `gia` | Bảng giá kèm ngày áp dụng, bàn giao, chèn ảnh mặt bằng | Giá hoặc bàn giao; ảnh mặt bằng nếu có | Không có giá và không có bàn giao |
| `ket` | Câu hỏi chọn A hay B để kéo bình luận | Tên dự án | Không bao giờ |

**Ảnh khách kèm** được chèn vào đúng đoạn:
- ảnh phối cảnh sau cảnh dựng toà;
- ảnh tiện ích ở đoạn tiện ích;
- ảnh mặt bằng ở đoạn giá.

Không kèm ảnh thì video chỉ có bản đồ.

**Prompt mẫu.** Theo khuôn "Nhãn: giá trị" như hiện nay, mỗi dòng một thông tin:

```
Kiểu video: Bản đồ 3D chung cư
Dự án: Savila
Khu vực: Khu đô thị Sala, Thủ Thiêm
Toạ độ: 10.7749, 106.7293
Số toà: 2
Số tầng: 12
Số căn: 56
Điểm đến: Chợ Bến Thành; Phố đi bộ Nguyễn Huệ
Tiện ích: Hồ bơi tràn bờ; Vườn trên không; Phòng gym
Giá: 184 triệu/m² (áp dụng từ 01/12/2026)
Bàn giao: Quý 4/2027
Ảnh 1: phối cảnh | Ảnh 2: tiện ích | Ảnh 3: mặt bằng
```

Thêm một dòng không bắt buộc `Diện tích ví dụ: 72 m²`. Có dòng này và có giá thì đoạn giá hiện thẻ "Ví dụ một căn" (diện tích nhân giá, ghi rõ là ví dụ), như Savila. Không có thì bỏ thẻ, không tự chọn diện tích.

**Lời đọc** là câu mẫu có chỗ trống cho từng đoạn, đọc giọng thân mật, câu ngắn như Savila. Số trong lời đọc thành chữ, trên hình hiện bằng số. Câu trong ngoặc vuông chỉ đọc khi khách có dòng đó. Bộ câu dưới đây là bản đầu để anh duyệt. Chốt rồi mới chỉnh máy quay theo, vì máy quay bám độ dài lời.

| Đoạn | Câu mẫu |
|---|---|
| `mo` | "Bay từ trên cao xuống {thành phố} nhé!" [ "Chỗ này là {Khu vực}." ] |
| `dat` | "Và ngay mảnh đất này, là dự án {Dự án}." |
| `toa` | "{Số toà} toà tháp, cao {Số tầng} tầng." [ "Tổng cộng {Số căn} căn hộ." ] "Trời tối xuống, cả toà lên đèn." |
| `anh` | "Đây là phối cảnh thật của dự án." |
| `duong` | "Từ đây đi {Điểm đến 1} khoảng {km} cây số, chừng {phút} phút." [ lặp cho điểm đến 2, 3, câu ngắn hơn: "Ra {Điểm đến 2}, khoảng {phút} phút." ] |
| `tien` | "Nhấc toà nhà lên xem bên trong có gì nha." "Có {tiện ích 1}, {tiện ích 2} và {tiện ích 3}." |
| `gia` | [ "Giá mở bán từ {Giá}, áp dụng từ {ngày}." ] [ "Ví dụ một căn {Diện tích ví dụ}, khoảng {tổng} tỷ." ] [ "Bàn giao {Bàn giao}." ] |
| `ket` | Có từ 2 điểm đến: "Nếu ở {Dự án}, bạn hay ra {Điểm đến 1} hay {Điểm đến 2} hơn? Bình luận cho mình biết nha!" Ít hơn 2 điểm đến: "Căn tầng thấp hay tầng cao, bạn chọn căn nào? Bình luận cho mình biết nha!" |

### Skill Hiệu ứng vệ tinh

- Khách chấm vị trí và chọn một kiểu hiệu ứng trong danh sách.
- Danh sách chỉ gồm các kiểu đã có code và anh chưa bỏ, theo bảng trong `skills/ban-do-3d/SKILL.md`:
  - kiểu `ve-tinh` 1, 2, 3, 4, 6, 7, 8, 9;
  - kiểu `ban-do-nghe-thuat`: màu nước, hành tinh tí hon, mạ vàng.
- Không đưa vào danh sách: kiểu 5 (cắt khối đất), kiểu 10 (so sánh hai khu), thành phố gạch, sách nổi. Anh đã bỏ các kiểu này.
- Kiểu 6 và 7 cần thêm một điểm đến.
- Video dài 6 giây, không lời, có nhạc nền và hiệu ứng tiếng.
- Prompt có dòng `Tên:` (tên dự án hay tên chỗ). Nhãn trên hình lấy từ dòng này. Tên thành phố hay tỉnh tra ngược từ tọa độ. Không có dòng `Tên` thì chỉ hiện tên thành phố.
- Máy quay, vùng ảnh và tâm tự tính từ tọa độ, không đặt tay như các mẫu.

### Skill Căn hộ

Giữ nguyên cách làm hiện tại, chỉ hiện trong cùng danh sách skill.

## Phần để người làm tự quyết

Các mục dưới đây em (Claude) tự quyết vì anh chưa nói tới. Anh muốn khác thì sửa.

- **Trang skill:** dùng lại ô soạn ở trang chủ. Danh mục BĐS có thêm hàng chọn skill. Chọn skill nào thì ô prompt điền sẵn prompt mẫu của skill đó. Không làm trang riêng.
- **Lô đất:** khách chỉ chấm một điểm. Lô đất là hình chữ nhật đặt giữa điểm chấm, cỡ tính theo số toà, xoay theo đoạn đường gần nhất nếu tính được, không thì không xoay.
- **Toà nhà:** viết lại phần toà nhà trong `compose.html` để nhận tham số: số toà từ 1 đến 4, số tầng, có đế. Số tầng thật lớn thì chiều cao hình được thu lại cho vừa khung, nhưng lời và chữ vẫn nói số thật. Dáng nhà là mô hình minh hoạ chung, không cố giống phối cảnh của khách.
- **Điểm đến:** tìm tọa độ theo tên bằng đúng dịch vụ tìm địa điểm mà ô chọn vị trí trên web đang dùng, giới hạn trong vùng quanh dự án. Không tìm được tên nào thì báo khách tên đó ngay lúc tạo job, không bỏ qua trong im lặng. Tối đa 3 điểm đến.
- **Ô ảnh Sentinel-2:** tính mã ô từ tọa độ thay vì ghi tay như mẫu Savila.
- **Mây:** ảnh vệ tinh chọn theo tháng ít mây như `ban-do.py` đang làm. Không có bước duyệt tay của anh trên web. Người làm thêm một bước kiểm tra tự động: mây che lô đất thì thử ảnh tháng khác.
- **Credit và giới hạn:** tính giống job căn hộ hiện nay. Không trừ credit theo token vì không gọi AI.
- **Render:** chia 3 phần chạy song song rồi ghép bằng ffmpeg, như skill `ban-do-3d` bước 7.
- **Kiểm tra trước khi giao:** máy tự kiểm độ dài, đủ khung, không có đoạn đứng hình, theo bước 8 của skill `ban-do-3d`.
- **Nhãn trên hình:** dùng tên khách điền, cắt ngắn nếu quá dài để không tràn mép.
- **Đoạn mở bản đồ 3D:** không vẽ đa giác tô sáng khu vực như Thủ Thiêm trong Savila, vì tên khu khách gõ thường không có ranh giới trên bản đồ mở. Chỉ hiện chữ: tên thành phố (tra ngược từ tọa độ) và tên khu khách gõ, kèm một vòng sáng quanh lô đất.
- **Kiểu vệ tinh không hợp chỗ:** dưới mỗi kiểu hiện một dòng "hợp với ..." lấy từ bảng trong `skills/ban-do-3d/SKILL.md`, ví dụ kiểu 3 "thành phố đêm" hợp với trung tâm. Không chặn khách chọn.
- **Trình sửa video và nút nhờ agent sửa:** ẩn với hai skill mới trong đợt này. Hai luồng này giả định spec căn hộ.

## Thành công là gì

- Lấy prompt Savila ở trên chạy qua web: ra video có mạch, chuyển động và độ đẹp gần bản `savila-v1.mp4`, không phải sửa tay chỗ nào.
- Một dự án chung cư khác ở thành phố khác, ví dụ Đà Nẵng, cũng ra video đúng chỗ, đúng số, không chữ đè.
- Prompt thiếu giá và thiếu ảnh: video ngắn lại, không có đoạn trống, không có số bịa.
- Skill vệ tinh: mỗi kiểu trong danh sách ra được video 6 giây ở một tọa độ bất kỳ trong Việt Nam.
