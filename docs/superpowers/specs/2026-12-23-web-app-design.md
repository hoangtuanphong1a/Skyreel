# SkyReel web app: thiết kế đợt 1 (giao diện đầy đủ, dữ liệu tạm)

Ngày: 2026-12-23. Trạng thái: chờ user duyệt bản cuối (đã qua vòng soát của builder).

## 1. Vì sao làm

SkyReel biến **bản đồ + ảnh dự án BĐS** thành video dọc 9:16 cho TikTok, Reels, Shorts. Một đối tác marketing BĐS đang chờ xem khả năng của nhóm. Cần một web app trông như sản phẩm thật để demo và để sau này nối phần làm video vào.

Tham chiếu: Maptake (editor video bản đồ của người anh của user; anh làm mảng lịch sử, SkyReel làm BĐS). Phân tích ở `research/doi-thu/maptake.md`. Maptake mạnh ở phần bản đồ bên ngoài; SkyReel thêm phần **bên trong dự án từ ảnh đối tác** và **thị trường Việt Nam**.

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu đợt 1**
- Đủ các trang của một SaaS làm video (mục 5), bấm qua lại được, tiếng Việt.
- Editor (mục 6) tương tác thật: kéo thả, cắt, đổi độ dài clip, chọn clip đổi panel thuộc tính, phát thử theo thời gian, xem trước bản đồ thật bằng MapLibre.
- Dữ liệu lưu trong trình duyệt, tải lại trang không mất.

**Không làm đợt này**
- Xuất video thật (render MP4), clip AI từ ảnh (Kling), giọng đọc thật.
- Backend, đăng nhập thật, thanh toán thật, gửi email.
- Landing page (làm sau, có thể tách app riêng vì cần SEO).
- Làm việc nhóm nhiều người cùng lúc.

**Phản mục tiêu** (có chạy cũng coi là hỏng)
- Trông như bê nguyên CapCut hoặc Premiere. Phải có các điểm riêng ở mục 6.2.
- Trông "AI làm": gradient tím, glow, icon tự vẽ, chữ em-dash, dropdown mặc định của trình duyệt.
- Nút bấm không làm gì mà không báo. Tính năng chưa có phải hiện rõ "Sắp có", không giả vờ chạy.
- Xuất video giả: nút "Xuất video" đợt này mở hộp thoại cấu hình rồi báo "Tính năng xuất đang hoàn thiện", không tạo file giả.

## 3. Ràng buộc

- Giao diện **tiếng Việt**, số theo kiểu Việt (1.200 căn, 2,8 tỷ, 12,4 ha).
- **Bảng màu** (docs/color/image.png): `#03045E` `#0077B6` `#00B4D8` `#90E0EF` `#CAF0F8`, cộng xám trung tính làm nền (user đồng ý 2026-12-23). Không thêm màu nhấn khác. Ngoại lệ có nghĩa: màu cảnh báo/lỗi đỏ, màu thành công xanh lá, chỉ dùng cho trạng thái.
- **Không dùng `<select>` mặc định**: mọi dropdown tự làm theo theme.
- **Không gạch dọc màu trước tiêu đề** section.
- Icon từ một bộ thư viện (Phosphor). Không vẽ SVG icon tay.
- Chữ: Be Vietnam Pro (hiển thị tiếng Việt tốt), số/timecode: JetBrains Mono.
- Máy dev là Windows. Không deploy khi chưa được bảo. Commit không ký Claude.
- **Demo chạy trên máy user** (user chốt 2026-12-23), deploy sau. Vì vậy dùng thẳng dịch vụ miễn phí (Nominatim, Overpass, OSRM demo, Esri); vẫn gói qua `src/api/geo.ts` để khi deploy đổi nhà cung cấp/thêm key mà không sửa component. Tôn trọng giới hạn Nominatim (tối đa 1 lời gọi/giây, có cache).
- Ảnh vệ tinh mẫu dùng Esri World Imagery, phải hiện dòng ghi nguồn "Esri, Maxar, Earthstar Geographics" khi bản đồ vệ tinh trên màn hình.

## 4. Cách làm (đã chọn)

| Phương án | Đánh đổi | Chọn? |
|---|---|---|
| **Vite + React + TS, dữ liệu tạm trong trình duyệt** | Nhanh có demo; editor chạy hết phía trình duyệt nên không cần server; dev server ổn định trên máy này | **Chọn** |
| Next.js một app cho cả landing + web app | Tốt cho SEO landing; nhưng Turbopack trên máy user từng lỗi khi chạy nền, editor không hưởng lợi từ SSR | Không |
| Làm luôn backend thật (NestJS copy từ hocdautumienphi, DB, lưu file, thanh toán) | Đúng sản phẩm cuối nhưng lâu; làm trước phần xuất video chưa kiểm được | Để sau (user chọn) |

Công nghệ:
- Vite, React 19, TypeScript, Tailwind v4 (`@tailwindcss/vite`), React Router.
- Zustand cho trạng thái editor (có undo/redo).
- MapLibre GL JS + Turf cho bản đồ; nền vệ tinh raster Esri; Nominatim (OpenStreetMap) cho ô tìm địa chỉ, có giới hạn tần suất.
- IndexedDB (qua `idb-keyval` hoặc tương đương) lưu dự án và ảnh tải lên (ảnh lưu dạng Blob).
- Motion (`motion/react`) cho chuyển cảnh UI nhẹ.
- **Lớp `src/api/`**: mọi đọc/ghi dữ liệu đi qua đây (hàm async trả Promise). Đợt này cài bằng IndexedDB; sau thay bằng gọi backend mà không sửa component.

Thư mục: `skyreel/web/`.

## 5. Các trang

Thanh điều hướng chung (trừ editor và đăng nhập): logo SkyReel, Trang chủ, Dự án, Mẫu, Tệp, nút "Dự án mới", ô tài khoản (gói hiện tại, hạn mức, đăng xuất).

| Trang | Đường dẫn | Nội dung |
|---|---|---|
| Đăng nhập / đăng ký | `/dang-nhap` | Email + mật khẩu, nút Google (chỉ giao diện). Đăng nhập tạm: nhập gì cũng vào, lưu người dùng mẫu trong trình duyệt |
| Trang chủ | `/` | Sửa 2026-12-23 theo góp ý user. Web thương mại làm nhiều loại video; làm trước Bất động sản, Review sản phẩm, Review địa điểm. Khung chat ở giữa: tab Loại video, mô tả với chữ gợi ý tự gõ, dải kịch bản cảnh (bay, hạ cánh, ảnh), vị trí (ẩn với review sản phẩm), định dạng 9:16/4:5/1:1/16:9, kiểu video, ảnh (kéo thả được), Bắt đầu. Khi focus cả khung có viền gradient mảnh. Bên dưới: dự án gần đây, mẫu gợi ý |
| Dự án | `/du-an` | Lưới thẻ dự án (ảnh bìa, tên, độ dài, ngày sửa, trạng thái Nháp/Đã xuất), tìm, lọc, đổi tên, nhân bản, xoá (có xác nhận) |
| Mẫu | `/mau` | Các kiểu video BĐS (mục 7). Xem trước dạng ảnh động/ảnh tĩnh, nút "Dùng mẫu này" tạo dự án mới |
| Tệp | `/tep` | Kho ảnh đã tải lên của mọi dự án và (sau này) video đã xuất; xem dung lượng đã dùng / hạn mức |
| Editor | `/du-an/:id/sua` | Mục 6 |
| Bảng giá | `/bang-gia` | 4 gói (mục 8), bảng so sánh, câu hỏi thường gặp. Nút nâng cấp chỉ ghi "Sắp mở thanh toán" |
| Tài khoản | `/tai-khoan` | Thông tin cá nhân, thương hiệu (logo, màu thương hiệu dùng cho thẻ số liệu, tên công ty), gói và hạn mức, đổi mật khẩu (giao diện) |
| 404 | `*` | Trang không tìm thấy có lối về Trang chủ |

Mỗi danh sách có trạng thái **đang tải** (khung xương), **trống** (hướng dẫn bắt đầu, nền vân đường đồng mức), **lỗi**.

## 6. Editor

Bố cục theo bản vẽ đã duyệt: `.superpowers/brainstorm/1031-1797993064/content/editor-v3.html` (màu cam trong bản vẽ đổi sang bảng màu xanh ở mục 9).

### 6.1 Vùng màn hình
- **Thanh trên**: logo (về Dự án), menu Tệp/Sửa/Cảnh/Xem/Trợ giúp, tên dự án sửa tại chỗ, thanh "chuyến bay" (Trên cao Xs > Vào nhà Ys), undo/redo, trạng thái lưu, Xem thử (phát toàn màn hình), Xuất video.
- **Trái: Nguồn**, 2 chế độ:
  - *Bản đồ*: ô tìm địa điểm; danh sách điểm (dự án, tuyến đường, tiện ích) có khoảng cách/thời gian; thêm/bớt vào video.
  - *Ảnh dự án*: tải ảnh (kéo thả hoặc chọn file), gắn nhãn (phối cảnh, mặt bằng, căn mẫu, tiện ích), ảnh đã dùng có viền nhấn, kéo ảnh vào timeline tạo clip.
  - Tab phụ: Kiểu thẻ (thư viện kiểu thẻ số liệu), Âm thanh (nhạc mẫu, giọng đọc: chỉ chọn, chưa phát thật).
- **Giữa: Xem trước** theo khung hình dự án: 9:16, 4:5, 1:1 hoặc 16:9. MapLibre thật cho cảnh bản đồ; ảnh cho cảnh ảnh; lớp phủ (khu đất, tuyến, thẻ, chữ) vẽ đúng vị trí. Nút HUD bay, Vùng an toàn. Thanh điều khiển: timecode, phát/dừng, lùi/tiến 1 khung, về đầu/cuối, âm lượng, toàn màn hình. Kéo/sửa thẻ trực tiếp trên khung.
- **Phải: Thuộc tính** đổi theo thứ đang chọn:
  - Cảnh bản đồ: độ cao, nghiêng, hướng nhìn, tâm nhìn (có keyframe), đường độ cao cả chương, kiểu chuyển động (Đều, Êm vào ra, Lao nhanh).
  - Điểm hạ cánh: 4 kiểu chuyển vào nhà (Lao xuyên mây, Zoom vào ảnh, Cắt thẳng, Lật cảnh).
  - Clip ảnh: kiểu chuyển động (Đẩy vào, Kéo ra, Lia ngang, Bay xuyên), tốc độ.
  - Thẻ số liệu / chữ: nội dung, kiểu thẻ, màu (trong bảng màu + màu thương hiệu), điểm gắn trên bản đồ, vào/ra, hiệu ứng vào.
  - Khu đất / tuyến đường: tên, màu, độ dày, hiện từ/đến.
  - Âm thanh: âm lượng, mờ vào/ra.
  - Không chọn gì: thông số dự án (khung hình, độ phân giải, độ dài).
- **Dưới: Timeline**
  - Thanh công cụ: chọn, cắt, hít (snap), xoá; **nút nhanh BĐS**: Thêm thẻ giá, Đo đường tới…, Tô khu đất, Tiện ích quanh dự án; thu phóng.
  - Hàng **Chương**: Trên cao / Vào nhà, cờ **Hạ cánh** kéo được (đổi thời điểm chuyển chương).
  - Track: T1 Chữ/số liệu, V2 Lớp bản đồ, V1 Cảnh quay, A1 Giọng đọc, A2 Nhạc nền. Đầu track: ẩn, khoá, tắt tiếng.
  - Clip: kéo để dời, kéo mép để đổi độ dài, cắt tại playhead, chọn nhiều (Shift), xoá, nhân bản. Clip bản đồ có dải ảnh vệ tinh thu nhỏ và **đường độ cao**; clip ảnh có dải ảnh và nhãn kiểu chuyển động.
  - Playhead kéo được, nhấp thước để nhảy.
- **Phím tắt**: Space phát/dừng, ←/→ một khung, S cắt, Delete xoá, Ctrl+Z / Ctrl+Shift+Z, Ctrl+D nhân bản, +/- thu phóng.

### 6.2 Điểm riêng của SkyReel (không có ở CapCut/Premiere)
1. Timeline 2 chương Trên cao / Vào nhà và cờ Hạ cánh.
2. Đường độ cao vẽ trên clip bản đồ.
3. HUD bay: bản đồ nhỏ vị trí camera, la bàn, độ cao/nghiêng/hướng.
4. Panel thuộc tính theo ngữ cảnh BĐS.
5. Nút nhanh tiếng Việt cho BĐS.
6. Nền vân đường đồng mức ở vùng trống.

### 6.3 Phát thử đợt này làm được tới đâu
- Cảnh bản đồ: camera MapLibre nội suy giữa các keyframe theo thời gian thật khi phát.
- Cảnh ảnh: ảnh tĩnh + chuyển động CSS (đẩy vào/lia) để mường tượng; clip AI thật làm ở công đoạn video.
- Lớp phủ hiện/ẩn đúng thời điểm. Âm thanh chưa phát.

## 7. Mẫu video có sẵn (dữ liệu tạm)

Dựa trên `research/TONG-HOP.md` và Maptake:
1. Vệ tinh → khu đất → căn hộ (mặc định).
2. Vị trí và tiện ích quanh dự án.
3. Đường tới sân bay/cao tốc/trung tâm (thời gian di chuyển).
4. Lô đất nền (viền lô, đường vào).
5. Tour mặt bằng → các phòng.
6. Tiến độ xây dựng.

Mỗi mẫu là một cấu trúc dự án dựng sẵn (cảnh, lớp, thẻ giữ chỗ) để thay địa chỉ và ảnh.

## 8. Bảng giá (đề xuất, số liệu tạm, chờ user chốt)

| | Miễn phí | Cơ bản | Chuyên nghiệp | Đại lý |
|---|---|---|---|---|
| Giá/tháng | 0đ | 299.000đ | 699.000đ | 1.990.000đ |
| Dự án | 3 | 15 | 50 | Không giới hạn |
| Độ dài video | 15 giây | 60 giây | 2 phút | 3 phút |
| Xuất | 720p, có logo | 1080p | 1080p + 4K | 4K |
| Clip AI từ ảnh/tháng | 0 | 20 | 80 | 250 |
| Thương hiệu riêng (logo, màu) | Không | Có | Có | Có |
| Làm video cho khách hàng | Không | Không | Có | Có, nhiều thương hiệu |

## 9. Hệ thống giao diện

- **Editor (tối)**: nền xám than hơi ánh navy (ví dụ `#0d0f14`, `#141821`, `#1b202b`, viền `#262c38`); màu nhấn `#00B4D8`; nhấn đậm/nút chính `#0077B6`; chữ sáng `#e6edf3`, chữ phụ xám; `#CAF0F8` cho chi tiết sáng (playhead, nhãn HUD); `#03045E` cho mảng chương Trên cao; chương Vào nhà dùng xám ấm trung tính để tách khỏi Trên cao.
- **Trang ngoài editor (sáng)**: nền trắng ngà xám (ví dụ `#f6f8fa`), thẻ trắng, chữ `#03045E`/xám đậm, nút chính `#0077B6`, nhấn `#00B4D8`, nền phụ `#CAF0F8`/`#90E0EF`.
- Bo góc thống nhất: panel/thẻ 8px, nút/ô nhập 6px, chip/tag tròn hẳn.
- Mỗi màu track cố định nghĩa: bản đồ, ảnh, lớp bản đồ, chữ, âm thanh (chọn trong bảng màu + xám; builder cân độ tương phản).

## 10. Responsive

- **Trang ngoài editor**: đủ cho điện thoại (≥360px), máy tính bảng (≥768px), máy tính (≥1280px). Lưới thẻ 1/2/3-4 cột.
- **Editor**:
  - ≥1440px: đủ 3 panel + timeline.
  - 1280-1439px: panel trái/phải hẹp lại, có thể thu gọn.
  - 1024-1279px: panel trái/phải thành ngăn kéo bật/tắt.
  - <1024px: hiện thông báo "Editor cần màn hình từ 1024px" kèm xem trước video chỉ xem; vẫn vào được danh sách dự án.
  - Màn hình thấp (cao <760px, như máy user 1536x695): timeline thu còn ~40% chiều cao, panel kéo đổi kích thước được.

## 11. Dữ liệu (mô hình trong `src/api/`)

- `User`: id, tên, email, gói, hạn mức đã dùng, thương hiệu.
- `Project`: id, tên, địa chỉ, toạ độ dự án, khung hình (9:16 | 4:5 | 1:1 | 16:9), độ dài, thời điểm hạ cánh, ảnh bìa, trạng thái, ngày tạo/sửa.
- `Scene` (track V1): id, loại `map` | `photo`, bắt đầu, độ dài; `map` có danh sách keyframe camera {t, lng, lat, độ cao, nghiêng, hướng} và kiểu nội suy; `photo` có assetId, kiểu chuyển động, tốc độ.
- `Overlay` (V2): khu đất (GeoJSON polygon), tuyến đường (GeoJSON line), ghim; màu, thời gian.
- `TextItem` (T1): kiểu (tiêu đề, thẻ số liệu, thẻ giá, kêu gọi), nội dung, điểm gắn (toạ độ hoặc vị trí màn hình), màu, vào/ra, hiệu ứng.
- `AudioItem` (A1/A2): nguồn (mẫu), âm lượng, thời gian.
- `Asset`: id, projectId, Blob ảnh, nhãn, kích thước.
- `Template`: id, tên, mô tả, ảnh xem trước, cấu trúc dự án mẫu.
- `Plan`: như mục 8.

Dữ liệu mẫu sẵn: 1 dự án demo Long Thành (tên giả "Aurora Residence", số liệu minh hoạ ghi rõ là mẫu), 6 mẫu ở mục 7.

## 12. Đi kèm

- `skyreel/web/docs/use-cases.md`: các tình huống dùng chính (môi giới tạo video mới từ địa chỉ + ảnh; sửa thẻ giá; đổi điểm hạ cánh; dùng mẫu; xem hạn mức) để kiểm tra thủ công.
- Sửa `AGENTS.md` (hiện ghi "Không có app để build") và `README.md` thêm mục web app.

## 13. Quyết định sau vòng soát (Claude tự chốt, user xem lại)

1. **Điểm, tuyến đường, thời gian đi lại**: dữ liệu thật cho mọi địa chỉ.
   - Tìm địa chỉ: Nominatim.
   - Tiện ích quanh dự án: Overpass API (trường học, chợ/TTTM, bệnh viện, công viên trong bán kính chọn được).
   - Tuyến đường và thời gian: OSRM (máy chủ demo công khai), trả về đường theo đường thật (GeoJSON).
   - Mọi lời gọi qua `src/api/geo.ts`: có cache trong IndexedDB, giới hạn tần suất, và khi dịch vụ lỗi thì rơi về ước tính đường chim bay (Turf) có ghi "ước tính".
   - Thời gian hiện ra luôn sửa tay được.
2. **Cờ Hạ cánh** là ranh giới giữa cảnh bản đồ và cảnh ảnh trên V1.
   - Kéo cờ thì cảnh bản đồ cuối dài ra/ngắn lại và cảnh ảnh đầu co/giãn tương ứng; các clip sau không xê dịch.
   - Không cho kéo quá độ dài tối thiểu 0,5 giây của hai cảnh kề.
   - Dữ liệu: `Project.landing = { t, style, duration }`, `style` ∈ xuyên mây | zoom vào ảnh | cắt thẳng | lật cảnh.
   - Phát thử có hiện chuyển cảnh: xuyên mây = lớp trắng mờ có vân mây; zoom vào ảnh = phóng to bản đồ rồi hoà vào ảnh; lật cảnh = xoay 3D CSS; cắt thẳng = không hiệu ứng.
3. **Keyframe camera**: làm cả hai cách.
   - Kéo/xoay bản đồ trong khung xem trước tại playhead rồi bấm "Đặt keyframe" (phím K).
   - Hoặc gõ số trong panel.
   - Đường độ cao trên clip và trong panel **chỉ để xem** ở đợt này.
4. **Mẫu và nút nhanh khi đổi địa chỉ**:
   - Camera và lớp phủ của mẫu lưu **tương đối** với tâm dự án (độ lệch toạ độ), nên đổi địa chỉ thì cả cụm dời theo.
   - "Tô khu đất" = vẽ đa giác trên bản đồ xem trước, sửa được đỉnh (dùng terra-draw hoặc tương đương), hoặc nhập file KML/GeoJSON.
5. **Địa hình 3D**:
   - Bật địa hình bằng dữ liệu độ cao Terrarium công khai trên AWS (không cần key).
   - Nhà 3D là lớp bật/tắt dùng dữ liệu tòa nhà của OpenFreeMap (không cần key), mặc định tắt.
   - "Độ cao camera" quy đổi sang zoom MapLibre theo vĩ độ.
6. **Hạn mức gói**:
   - Có kiểm tra và cảnh báo (vượt số dự án, độ dài video, dung lượng) kèm nút "Xem bảng giá".
   - Trang Tài khoản có công tắc "Đổi gói (chế độ demo)" để thử các gói.

## 14. Để builder tự quyết

- Thư viện kéo thả timeline (tự viết bằng pointer events hay dùng thư viện), cách tổ chức component, tên file.
- Chính xác mã màu xám và màu track trong khuôn khổ mục 9, miễn đạt tương phản WCAG AA cho chữ.
- Cách nội suy camera (tuyến tính/ease) miễn có 3 kiểu ở mục 6.1.
- Ảnh minh hoạ mẫu: dùng ảnh vệ tinh Esri chụp sẵn hoặc ảnh giữ chỗ; không dùng lại asset của motionsites/Maptake/PT Film.
