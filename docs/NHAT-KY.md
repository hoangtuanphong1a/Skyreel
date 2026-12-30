# Nhật ký train skill

Mỗi ngày một mục, mới nhất ở trên. Mỗi mục: đã thử gì, kết quả (đã chạy thật hay chỉ là giả định), bài học, sửa skill chỗ nào.

## 2026-12-30 (khuya, đợt hai): thêm bốn nhóm công cụ cho editor

- User thấy ít công cụ sửa. Đã thêm: 9 bộ lọc màu và chỉnh sáng, tương phản, rực, ấm lạnh; phóng, dời, xoay, lật, nền đen, trắng hoặc mờ; 8 kiểu chuyển cảnh; phông, cỡ, màu, viền chữ, 2 kiểu thẻ mới, nhãn dán và logo tải lên; phát ngược, dừng hình, tách tiếng, tốc độ 0,25x đến 4x, tự hạ nhạc, chép và dán.
- Chạy thật bằng Chrome, tệp thử tự tạo (thanh màu): bấm từng công cụ qua giao diện, xuất 1080p, so 25 khung xem trước với khung MP4 cùng thời điểm. Vị trí, màu, 8 kiểu chuyển cảnh, xoay, lật, 0,25x và 4x đều trùng.
- Lỗi tìm ra khi so và đã sửa: nhãn dán vừa thêm bị vô hình vì playhead đứng đúng lúc bắt đầu hiện; nền mờ lúc xem trước nhoè rộng và tối mép hơn bản xuất; chữ hiện nhanh hơn bản xuất; ở màn 1100 px bấm Hiệu ứng không mở cột trái.
- Lệch nhỏ còn lại: giữa chỗ "Qua đen", bản xuất tối hơn xem trước một chút.
- Tham khảo từ các bộ vừa tải: `video-use` (số màu của kiểu Ấm và Rõ nét), `ffmpeg-skill` (danh sách công cụ nên có), `hyperframes` (danh mục chuyển cảnh), `autoclip`. Không chép mã.
- Chưa kiểm: video quay bằng điện thoại, video HDR, tệp lớn, Edge, Safari; phát ngược lúc xem trước có thể giật; tiếng chỉ kiểm bằng số đo, chưa ai nghe.

## 2026-12-30 (khuya): editor cắt ghép video và xuất MP4 thật

- User muốn menu "Chỉnh sửa" trên header mở cửa sổ sửa video dùng được thật. Lúc đầu làm nhầm thành trang mới; user chỉ ra là phải dùng editor kiểu CapCut đã có ở `/du-an/:id/sua`. Đã bỏ trang mới, đưa hết vào editor cũ.
- Editor thêm: tab Video (tải lên, lấy video SkyReel đã làm), clip video trên timeline có ảnh nhỏ, tách, kéo ngắn, đổi thứ tự, tốc độ, âm lượng, cách đặt trong khung; tải nhạc và giọng thật; nút Xuất video ra MP4 720p hoặc 1080p.
- Chạy thật bằng Chrome trên máy này, tệp thử tự tạo (thanh màu, nền xanh, tiếng bíp): tải 2 video, tách, xoá đoạn đầu, kéo ngắn, đổi thứ tự, thêm thẻ giá và nhạc, xuất 720p dài 8 giây trong khoảng 3 giây; ghép video có sẵn với ảnh, xuất 1080p dài 10,5 giây trong 5,4 giây. Thẻ giá và cảnh ảnh trong MP4 trùng với khung xem trước.
- Lỗi tìm ra khi chạy thật và đã sửa: bấm Tách khi đang chọn clip khác thì không có gì xảy ra; ghi "4K" trong khi chỉ xuất tối đa 1080p; dự án video có thêm ảnh hiện nhầm chương "Vào nhà".
- Skill đã dùng: quy tắc vuốt tiếng 30 ms ở chỗ cắt của `video-use`, `ffmpeg-skill check` để kiểm tệp ra, `impeccable` để soi giao diện.
- Chưa có: xuất cảnh bản đồ, 4K, tiếng cho thư viện nhạc mẫu, hiệu ứng nảy của thẻ chữ trong MP4 (chỉ hiện mờ dần và trượt).
- Chưa kiểm: video quay bằng điện thoại, tệp lớn gần 300 MB, tải lên qua mạng thật, Edge, Safari.

## 2026-12-30 (tối): nối cách render bằng card đồ hoạ vào web

- User chốt: đưa cách render mới lên giao diện web trước, nội dung video tính sau.
- Trang video, bước duyệt: nút chính "Duyệt, render trên máy này" dựng video ngay trong trình duyệt, có khung xem trước, phần trăm, thời gian còn lại, nút Huỷ; xong tự lưu lên máy chủ. Vẫn chọn được "Render trên máy chủ". Máy không có card đồ hoạ hoặc trình duyệt thiếu bộ mã hoá thì trang nói lý do và chỉ còn đường máy chủ. Lưu lỗi thì giữ video để tải về hoặc lưu lại, không phải render lần nữa.
- Mã: tách phần render ra `engine/trinh-duyet/render.js`, lệnh `render-gpu.mjs` và web dùng chung một bản. Vite đưa `engine/styles/ban-do-3d` ra `/khuon/ban-do-3d/`, không chép tay. Máy chủ thêm `GET /video-jobs/:id/render/:name` (chỉ 4 tệp cần để render) và `PUT /video-jobs/:id/video` (tối đa 300 MB, kiểm đúng mp4 H.264 1080x1920 và độ dài).
- Chạy thật bằng Chrome trên máy Intel Iris Xe, job Savila `cmy74mjor0001rwy89a6j2qaq`: bấm duyệt tới lúc web báo xong mất 168 giây (nạp cảnh, render 1383 khung, lưu). Bản đồ, lời đọc, ảnh tĩnh có sẵn từ 2026-12-28, không tính trong số này. Tệp lưu ra 46,1 giây, 71 MB, ffmpeg giải mã hết không lỗi. Lưu nhanh vì máy chủ nằm cùng máy.
- Test: server 105/105; web 205/207, 2 lỗi trong `router.test.tsx` có từ trước.
- Chưa kiểm: job có ảnh khách, tạo mới từ đầu tới cuối trên web trong một lượt, tab chạy nền, Edge, Safari, điện thoại, tải lên qua mạng thật.
- Lưu ý: bật API thì job còn trạng thái RUNNING tự render lại bằng CPU, làm máy rất nặng. Xem trạng thái job trước khi bật.

## 2026-12-30: video Bản đồ 3D hoàn chỉnh đầu tiên, render bằng GPU trong trình duyệt

- Lộ trình mới: `docs/LO-TRINH.md`. Buổi này làm bước 1.
- Thêm `engine/render-gpu.mjs` và `engine/trinh-duyet/` (`index.html` tua khung và mã hoá, `ve-chu.js` vẽ chữ, ghim, bảng giá, ảnh, phụ đề lên canvas, `mp4.js` tự viết phần đóng gói mp4, không cài thêm thư viện).
- Chạy thật trên máy Intel Iris Xe, job Savila `cmy74mjor0001rwy89a6j2qaq`. Bản đồ, lời đọc và tiếng có sẵn từ 2026-12-28, số đo chỉ tính render: nạp cảnh 5,8 giây, 1383 khung trong 134 giây (khoảng 10 khung/giây), tiếng 0,4 giây. Ra mp4 1080x1920, 46,1 giây, H.264 và AAC, 71 MB.
- Đã kiểm: ffmpeg giải mã hết file không lỗi (bản v1), tiếng lệch 0 ms so với `tieng.wav` ở 3 mốc (bản v1), so mắt khung canvas với khung HTML gốc, `node --test engine/trinh-duyet/mp4.test.mjs` 2/2.
- Sửa lỗi có sẵn trong khuôn: dòng ghi nguồn bị cắt hai đầu; nhãn ghim đè phụ đề; phụ đề cắt ngang con số.
- Chưa kiểm: khối ảnh khách trong `ve-chu.js` (job này không có ảnh), Edge, Safari, điện thoại, máy khác. Chưa nối vào web. Phải giữ tab mở khi render là giả định, chưa thử tab chạy nền.
- User nhắc: video Savila làm theo video mẫu nên không đăng, chỉ giữ nội bộ để kiểm kỹ thuật. Khuôn trên web cũng theo mạch phim đó, cần mạch riêng trước khi đưa môi giới xem. Số "12 tầng" chỉ có trong video mẫu, prompt chạy thử còn sót.

## 2026-12-29: thử render video Bản đồ 3D ngay trong trình duyệt (GPU máy khách)

- Lý do: render trên máy chủ bằng CPU (SwiftShader) chỉ được khoảng 7 khung/phút, video 46 giây mất cả tiếng. Thử xem trình duyệt dùng GPU thật thì nhanh cỡ nào.
- Cách làm (thử nghiệm bỏ đi được, ở `lab/render-trinh-duyet/`, không commit): trang tải `compose.html` của kiểu ban-do-3d vào iframe cùng nguồn, gắn `window.SPEC` của job thật, gọi `seek(t)` từng khung, chép canvas WebGL (cộng lớp bloom) sang OffscreenCanvas, mã hoá H.264 bằng WebCodecs `VideoEncoder`. Chrome thật mở không giao diện qua puppeteer với ANGLE D3D11.
- Dùng dữ liệu có từ trước: ảnh vệ tinh, dữ liệu bản đồ và spec của job `cmy74mjor0001rwy89a6j2qaq` đã tạo ngày 2026-12-28 (lúc chạy thử từ web). Lần này chỉ đo khâu render, không tính khâu chuẩn bị dữ liệu.
- Chạy thật trên máy anh (Intel Iris Xe): nạp cảnh 10,7 giây, 150 khung (5 giây video) trong 8,9 giây, tức 16,8 khung/giây. Cùng 150 khung bằng CPU mất khoảng 21 phút. Đã xem 3 khung (đầu, giữa, cuối): ảnh vệ tinh và nhà 3D đúng, không đen.
- Chưa có: chữ, ghim, bảng giá, phụ đề (là DOM, phải vẽ sang canvas), tiếng, đóng gói mp4 trong trình duyệt (lần này ra file .h264 thô, đóng gói bằng ffmpeg ở máy). Thời gian cho cả 46 giây (ước khoảng 1,5 phút) là suy ra từ 5 giây đầu, chưa chạy; đoạn đêm và đoạn dựng nhà có thể nặng hơn.
- Lần 2, dự án mới từ đầu (không dùng dữ liệu có sẵn, không cache): prompt "Thử nghiệm Sông Hàn" ở Đà Nẵng, chạy `prepare()` thật của server qua `lab/render-trinh-duyet/chuan-bi.ts`, bỏ khâu ảnh tĩnh. Thời gian: tra điểm đến 5 giây, ban-do.py 5 phút 33 giây, duong-di.py 2 phút 7 giây, am-thanh.py (giọng đọc chạy CPU) 5 phút 37 giây, hieu-ung.py 0,6 giây, tổng 13,4 phút. Render 5 giây trên trình duyệt: nạp cảnh 13,5 giây, 150 khung trong 5,1 giây.
- Lỗi ở phía em: toạ độ em tự chọn (16.0614, 108.2290) nằm trên sông Hàn sát cầu Rồng, nên khu đất và toà nhà nằm trên mặt nước. Hệ thống không chặn toạ độ rơi xuống nước; nên thêm bước kiểm này.
- Bài học: nút thắt là CPU giả lập WebGL, không phải khuôn video. Hướng render ở máy khách đáng làm tiếp; không cần API key Claude.

## 2026-12-28: skill "Bản đồ 3D chung cư" làm từ web, chạy thử thật 3 job

**User yêu cầu:** khách chọn kiểu video BĐS trên web, sửa prompt mẫu, gửi ảnh; server dựng video không dùng AI. Xem ảnh tĩnh và nghe lời đọc, duyệt rồi mới render.

**Đã làm:** web có chip chọn kiểu (Căn hộ, Bản đồ 3D chung cư), prompt mẫu, chọn vị trí dự án thay dòng Toạ độ; trang job có bước duyệt (ảnh tĩnh, lời đọc, nút "Duyệt, render video", "Sửa prompt"). Server: trạng thái REVIEW, duyệt rồi mới vào hàng render, cache bản đồ theo toạ độ.

**Đã chạy thật:**
- Job Savila (TP.HCM, không ảnh): chuẩn bị xong, 7 ảnh tĩnh. Lần đầu nền đất đen: SwiftShader (WebGL chạy bằng CPU trong Chrome không GPU) vẽ texture canvas 8192 px thành đen. Hạ cả 3 canvas xuống 4096 thì ra đủ ảnh vệ tinh, đường, cây.
- Pin điểm đến đè chip "SkyReel · Bản đồ 3D" và nhãn pin đè tiêu đề: chip mờ đi khi pin chạm, nhãn pin trong vùng tiêu đề bị ẩn. Đã xem lại ảnh tĩnh, hết đè.
- "Sửa prompt" đưa về trang chủ với prompt cũ, chip đúng kiểu; chạy lại dùng cache bản đồ nên nhanh.
- Job Đà Nẵng lỗi "Không có ảnh nào phủ đủ vùng". Nguyên nhân: tên ô Sentinel tính bằng MGRS là 49QBT, kho ảnh không có ô này; Đà Nẵng nằm trong ô 48PZC và 49PBT (múi, dải vĩ độ bên cạnh). Sửa `engine/ban-do.py`: tìm ảnh theo vùng qua STAC earth-search, chỉ nhận ảnh có khung chứa trọn vùng, đọc thẳng phần cần từ COG (`/vsicurl/`) thay vì tải cả file. Chạy thử: Đà Nẵng 36 giây (48PZC, mây 0,1%), TP.HCM 30 giây (48PXS). STAC lỗi thì quay về liệt kê theo ô như cũ.
- Job Hà Nội lỗi mạng khi tải dữ liệu nhà Overture (lỗi tạm thời, chưa chạy lại).
- "Làm lại từ đầu" không nạp lại ảnh: web gọi `input/input/01.jpg`. Sửa `inputFile` bỏ tiền tố `input/`, có test.
- Chip kiểu video giờ theo dòng "Kiểu video" trong prompt khi khách tự gõ.

**Chưa có video nào xuất ra.** Render 46 giây bằng CPU khoảng 7 khung mỗi phút mỗi phần, cả video ước 65 phút. Server dev ở chế độ watch tự khởi động lại giữa chừng làm render chạy lại từ đầu. User dừng hết.

**Bài học:** đừng đoán tên ô ảnh vệ tinh, hỏi kho theo vùng. Render bằng CPU quá chậm cho web khách tự làm; cần đo render bằng GPU (Colab hoặc máy thuê, không chạy trên máy user vì máy yếu) và hỏi môi giới có trả tiền không trước khi làm tiếp.

**Test:** web 195/197 (2 bài `router.test.tsx` đỏ từ trước, đã kiểm ở HEAD), server 97/97.

## 2026-12-25: hai phim Peninsula Private Đà Nẵng, trông như quay thật

**User yêu cầu:** làm hai video theo hai clip mẫu motionsites (công trường mọc thành toà nhà, chọn tầng rồi vào căn hộ), dùng ảnh dự án user gửi, không làm khối 3D. Xem bản đầu của video 2, user nói chỉ mới vẽ bề ngoài, phải dựa vào bản thiết kế phục dựng phòng và nội thất, xây lên, dài 90 giây.

**Đã làm:** skill mới `skills/phim-phoi-canh/`; kiểu hình `engine/styles/phoi-canh/` (`dung-toa`, `chon-tang`, phần `xayCan`); chụp khuôn `engine/khuon.mjs`; công cụ tạo ảnh và cảnh quay ở `tools/canh-quay-ai/`. `render.mjs`, `anh-tinh.mjs` nhận `w`, `h` và `clips` trong spec; `hieu-ung.py` thêm tiếng công trường. Mẫu: `engine/samples/peninsula/` (`1-dung-toa`, `2-chon-tang`, `3-xay-can`), mỗi mẫu có `prompt.txt`.

**Nguồn số liệu:** tài liệu dự án user gửi. Căn P2-05: 8,15 x 10,05 m, thông thuỷ 72,8 m², tim tường 81,6 m².

**Mô hình đã dùng:** FLUX.2-klein-4B (Apache-2.0). Wan2.2-TI2V-5B (Apache-2.0), bản Turbo của quanhaol không ghi giấy phép, cần xác nhận trước khi bán dịch vụ.

**Đã chạy thật:** xuất ba phim ở 1920x1080, 30 khung mỗi giây: `1-dung-toa` 16 giây, `2-chon-tang` 19 giây, `3-xay-can` 90 giây. Đếm đủ khung, không có đoạn đứng hình, tiếng không vỡ (đỉnh từ −2,3 tới −5,1 dB). Đã xem ảnh trích dọc từng phim. User đã chê bản `2-chon-tang`, `3-xay-can` là bản thay thế, chưa có phản hồi.

**Bài học:** khuôn 3D chỉ để giữ đúng bố cục, hình lên phim là ảnh AI chiếu lại lên khuôn. AI hay bịt ô cửa trong ảnh gạch và hay vẽ thêm cửa sổ, phải so từng ảnh với bản vẽ. Chữ AI viết hay sai chính tả.

**Còn thiếu:** vật liệu, màu nội thất và cảnh ngoài cửa sổ là AI vẽ minh hoạ, chưa đối chiếu với nhà mẫu thật. Claude không nghe được âm thanh. Chưa chạy thử trên Windows.

**Lưu ý:** `clip/*.mp4` là bản nén của các thư mục khung hình cùng tên. Mất thư mục thì tách lại: `ffmpeg -i ho.mp4 -start_number 0 -q:v 2 ho/%04d.jpg`. Video `3-xay-can` trong repo là bản nén nhẹ.

## 2026-12-25: 5 video vệ tinh TP. Hồ Chí Minh

**User yêu cầu:** làm thêm video vệ tinh, địa điểm Hồ Chí Minh.

**Đã làm:** `engine/samples/ve-tinh-hcm/`, khu Landmark 81 và khúc sông Sài Gòn (Bình Thạnh), mỗi video 6 giây: `1-vu-tru`, `3-ngay-dem`, `4-radar`, `7-theo-duong` (tới chợ Bến Thành), `15-ma-vang`. Mỗi thư mục có `hcm-<tên>.mp4`, `spec.json`, `tieng.wav`, `prompt.txt`. Tên file có `hcm-` vì `xuat-mau-web.py` lấy tên file làm id, trùng tên sẽ đè video Đà Nẵng. Chưa thêm 5 video vào danh sách trong `xuat-mau-web.py`.

**Bài học:**
- Overture chỉ có một khối hộp cho Landmark 81 và ghi sai chiều cao Bitexco (20 m). `thap.py` dựng lại dáng hai tháp, chạy sau `ban-do.py`.
- Khúc sông ở cầu Bình Lợi và các kênh hẹp bị bỏ sót nên hiện màu đen. Thêm `"nuocThem"` vào `ban-do.json`, `anh-ve-tinh.py` lấy thêm mặt nước từ Overture.
- Tháp 461 m vượt khỏi khung của cảnh mạ vàng. `ma-vang.js` nhận thêm `xa`, `nhinCao`, `caoNha`; không ghi thì giữ như cũ.

**Đã kiểm:** cả 5 video đủ 180 khung, 6,0 giây, có tiếng, không đứng hình. Chưa nghe được âm thanh, chưa chạy lại trên Windows. Số phút đi đường là ước tính.

## 2026-12-25: dựng trang chủ mới theo mockup v3

**User yêu cầu:** "giao diện hôm qua khá tốt, bắt đầu build lại trang chủ cho SkyReel và dùng cho đúng logo". Sau đó: video giữa vòng phải hiện ngay khi quay tới, không chờ.

**Đã làm (web):**
- `HomePage.tsx`: tiêu đề serif Playfair Display (cài `@fontsource/playfair-display`, tự host, có bộ chữ tiếng Việt), dòng hai in nghiêng màu sky; hai thẻ kính nghiêng hai bên (chỉ hiện khi màn từ 1360px); con dấu chữ chạy vòng; composer giữ nguyên logic, viền gradient luôn bật; dưới cùng là thẻ Gần đây (3 dự án) và Công cụ (Làm nét ảnh, Tệp). Bỏ khối ô "thử câu mẫu" cũ.
- `components/SampleOrbit.tsx` (mới): vòng 3D các mẫu từ `/mau/mau.json`, kéo chuột/vuốt để quay, mẫu ở giữa phát trong khung; bấm khung mở màn xem lớn (dùng lại `Viewer` của trang Mẫu, thêm nút và phím trước/sau); phím mũi tên và Enter dùng được; tự chuyển mẫu sau 6 giây để yên. Không có manifest thì ẩn.
- Logo: header vẫn dùng `ui/Logo` (`/brand/mark-clear.png`), mockup dùng icon tạm nên không chép icon đó.
- Sửa độ trễ: trước chờ vòng dừng hẳn mới chọn, thêm 280ms mờ và tải video mới mỗi lần đổi. Giờ chọn ngay khi một mẫu quay tới giữa (cả lúc đang kéo), mọi video nằm sẵn chồng nhau trong khung, mẫu kề bên tải trước.

**Đã chạy thật:** tsc sạch, oxlint sạch ở file mới, 13 test pass (3 test mới cho vòng mẫu). Kiểm trên trình duyệt (tab riêng, tài khoản khachhang): 1440px và 390px không tràn ngang, logo đúng, kéo vòng đổi video ngay, thả tay 150ms là mẫu mới đã phát, mở/đổi/đóng màn xem lớn được.

**Chưa kiểm:** điện thoại thật, máy yếu (12 video trong khung, chỉ mẫu đang chọn và hai mẫu kề tải đầy đủ).

## 2026-12-24 (tối, tiếp): prompt cho từng video mẫu

**User yêu cầu:** ghi prompt của từng video và đặt cạnh video, để VS Code làm nút sao chép prompt.

**Đã làm:** 15 file `prompt.txt` trong `engine/samples/`, mỗi thư mục video một file (UTF-8). Không viết cho các kiểu user đã bỏ: 5, 10, 11, 12. Đây là prompt viết lại từ video đã xong, không phải nguyên văn lời chat, và chưa chạy thử lại từ đầu bằng prompt.

## 2026-12-24 (tối, tiếp): đưa video mẫu lên trang /mau, viết catalog bài học cho agent

**User yêu cầu:** đưa toàn bộ video mẫu trong `engine/samples` (dựng trên Claude app) lên web SkyReel, và học hết các video này cho agent làm.

**Đã làm:** script mới `engine/xuat-mau-web.py`: nén mỗi mẫu về 720x1280 kèm ảnh bìa, ghi `web/public/mau/mau.json` (16 mẫu, sau còn 12). Thư mục này thêm vào `.gitignore`, vì có dữ liệu tờ rơi người quen và thương hiệu P/S thật. Trang `/mau` (`TemplatesPage.tsx`) viết lại: nhóm theo loại (BĐS, sản phẩm, giải thích, hiệu ứng vệ tinh), nút lọc tự làm, rê chuột phát thử không tiếng, bấm mở khung xem có tiếng kèm kiểu, thời lượng, giọng. Không có `mau.json` thì hiện trạng thái trống như cũ. Catalog mới `skills/quy-trinh-video/MAU-DA-LAM.md`: bảng mẫu, trạng thái duyệt, mạch lời từng mẫu, bài học, quy luật chung. `quy-trinh-video` trỏ tới file này ở bước "Trước khi bắt đầu".

**Đã chạy thật:** xuất 16 mẫu bằng ffmpeg; `tsc -b` sạch; test `TemplatesPage.test.tsx` 4/4 qua.

**Bài học:** kiểu 10 (so sánh hai khu) đã bị anh bỏ nên không đưa lên trang mẫu, catalog ghi "Bỏ". Không đưa các bản thử kỹ thuật (`ghep/end`, `sat`, `tr`, `kling30`, `peninsula/cmp-25d`, `sat-test`, `so-sanh`) và `skill-bds` v1, v2.

**User bỏ:** Peninsula 12B, bản bay 2.5D, ghép vệ tinh với clip Kling (sản phẩm train lỗi) và hiệu ứng cắt khối đất. Đã gỡ khỏi trang mẫu, ghi "Bỏ" trong catalog, chuyển `engine/samples/peninsula`, `ghep`, `ve-tinh/5-khoi-dat` vào Thùng rác.

**Còn thiếu:** trạng thái "thử" của nhiều mẫu là do anh chưa nhận xét riêng; chưa đăng mẫu nào nên chưa có số liệu lượt xem.

## 2026-12-24 (tối, tiếp): 5 phong cách mới, không giống ảnh vệ tinh

**User yêu cầu:** bỏ hẳn kiểu so sánh hai khu; làm thêm 5 video phong cách khác, không dùng lại mẫu có sẵn, không trùng lặp.

**Đã làm:** kiểu hình mới `engine/styles/ban-do-nghe-thuat/` gồm: gạch đồ chơi, sách giấy nổi, tranh màu nước, hành tinh tí hon, mạ vàng. Mẫu và video ở `engine/samples/ve-tinh-3/`. Vẫn là Đà Nẵng, dữ liệu phố và nhà thật, 6 giây mỗi video.

**Đã chạy thật:** dựng đủ 5 video trên Linux, xem ảnh tĩnh và dải khung hình từng video. Chưa chạy trên Windows. Claude không nghe được nhạc bằng tai.

**Bài học:** muốn khác hẳn thì đổi chất liệu và cách mở cảnh, không chỉ đổi góc máy; quả cầu còn phẳng thì đừng quay quanh tâm, cảnh sẽ trượt đi cả cây số; tấm sáng quá mạnh trong phòng phản chiếu làm nền đen loá trắng.

**User nhận xét:** bỏ kiểu gạch đồ chơi và sách giấy nổi vì sai tiêu chí "video triệu đô". Từ nay chọn phong cách phải sang và đắt tiền trước, lạ mắt sau.

**Còn thiếu:** user chưa chọn phong cách nào để làm tiếp cho dự án thật.

## 2026-12-24 (tối, tiếp): thêm 5 kiểu video vệ tinh, từ kiểu 6 đến kiểu 10

**User yêu cầu:** hỏi thêm ý tưởng, rồi bảo làm thêm 5 video. Trong 6 ý đã đưa, bỏ ý phân lô theo giá vì cần bảng hàng thật.

**Đã làm:** thêm vào `engine/styles/ve-tinh/`: vòng 5, 10, 15 phút; bay theo đường ra sân bay; từ đất trống mọc lên thành phố; nắng, mây, mưa; so sánh hai khu. Script mới `engine/duong-di.py`. `ban-do.py` thêm `cayTam`. Mẫu và video ở `engine/samples/ve-tinh-2/`.

**Đã chạy thật:** dựng đủ 5 video trên Linux, xem ảnh tĩnh và dải khung hình từng video. Chưa chạy trên Windows. Claude không nghe được nhạc bằng tai.

**Bài học:** ảnh vệ tinh 10 m bị mờ khi máy quay xuống thấp, vẽ thêm lớp đường nét cao từ dữ liệu mở (`son`) thì rõ; nhãn ở mép phải tự lùi vào màn hình.

**User nhận xét:** không đánh giá cao kiểu 10 (so sánh hai khu), dừng làm mẫu này.

**Còn thiếu:** số phút là ước tính, chưa đối chiếu với đi thực tế.

## 2026-12-24 (tối, tiếp): 5 kiểu video vệ tinh, mỗi video 6 giây

**User yêu cầu:** 5 video vệ tinh khác kiểu, khác bối cảnh, cùng một chỗ, mỗi video 6 giây, không lấy Thủ Thiêm.

**Đã làm:** chọn cửa sông Hàn, Đà Nẵng. Kiểu hình mới `engine/styles/ve-tinh/` gồm: từ vũ trụ lao xuống, từng năm 2017 đến 2026, ngày sang đêm, quét radar, khối đất cắt rời. Script mới `anh-ve-tinh.py`, `nhac-nen.py`; `ban-do.py` thêm `nhaDay`; `render.mjs` nhận mọi đường dẫn trong `map` và bỏ bước vẽ lặp khi trang không có ảnh. Mẫu và video ở `engine/samples/ve-tinh/`.

**Đã chạy thật:** dựng đủ 5 video trên Linux, xem ảnh tĩnh và dải khung hình từng video. `anh-ve-tinh.py` đã chạy lại từ đầu ở thư mục khác. Chưa chạy trên Windows. Claude không nghe được nhạc bằng tai.

**Bài học:** hiểu nhầm "5 video khác bối cảnh" thành 5 địa điểm, nên hỏi lại ý "kiểu" trước; biển trong ảnh ghép hay bị ô vuông, tô lại theo khoảng cách tới bờ thì sạch.

**Còn thiếu:** danh sách dự án có thật của user để đổi địa điểm.

## 2026-12-24 (tối): video quảng bá sản phẩm 30 giây, thử với bàn chải điện P/S

**User yêu cầu:** làm video 30 giây quảng bá sản phẩm theo tinh thần clip mẫu (bình giữ nhiệt, 9,5 giây), nhưng dựng lại hết bối cảnh, giọng, chuyển cảnh, hình sản phẩm. Thử với bàn chải điện P/S. Sau đó: giọng nữ ngọt ngào; nghe 4 giọng thì khen cả bốn, bảo lưu hết và dùng giọng 2 (Ngọc Huyền) làm chính.

**Đã làm:** skill mới `skills/video-san-pham/`; kiểu hình `engine/styles/san-pham/`; bàn chải và phòng tắm 3D bằng Blender ở `engine/blender/ban-chai.py`, nội suy khung bằng RIFE ở `engine/blender/noi-khung.py`; 4 giọng ở `engine/giong-nu/`; `hieu-ung.py` thêm tiếng rung, nước, bọt, chuông; `am-thanh.py` thêm `tail`; `render.mjs` nhận `spec.frames`. Mẫu: `engine/samples/ban-chai/`.

**Nguồn số liệu:** [trang sản phẩm P/S](https://www.psvietnam.vn/ban-chai-dien-s100-pro.html), [trang bảo hành P/S](https://www.psvietnam.vn/ban-chai-dien-s100-pro/dang-ky-bao-hanh-1-doi-1.html). Màu và dáng theo bài mô tả của miui.vn.

**Đã chạy thật:** dựng đủ 717 khung và ghép trọn video 29,8 giây trên Linux; xem ảnh tĩnh giữa cảnh và lúc chuyển cảnh; máy nghe lại cả bài có nhạc, đủ lời. Chưa chạy Blender trên Windows. Cảnh đứng yên dựng 1 trong 3 khung (bọt: 1 trong 2), phần còn lại do RIFE nội suy.

**Bài học:** chốt giọng trước khi dựng hình; dòng quang học thường làm méo lá cây và mép gương, RIFE thì không; phải dựng cả căn phòng sau máy quay thì gương và crôm mới thật.

**Còn thiếu:** bàn chải dựng theo mô tả, chưa có ảnh thật để khớp từng chi tiết; chính sách bảo hành trên trang P/S ghi từ 15/7/2022, chưa xác nhận còn áp dụng; Claude không nghe được giọng bằng tai.

## 2026-12-24 (tối): ban-do-3d, chiều sâu và đèn phòng lúc trời tối

**User nhận xét:** mẫu hơn ở chiều sâu và khác biệt sáng tối, trời tối thì các phòng lên đèn rất đẹp.

**Đã làm:** `engine/styles/ban-do-3d/compose.html` chuyển ngày sang đêm rõ hơn, phòng lên đèn dần, bóng tiếp xúc; `spec.json` mẫu savila đổi mốc hoàng hôn và đưa máy quay gần hơn (bản cũ: `spec-v1.json`).

**Đã chạy thật:** khoảng 20 ảnh tĩnh các mốc ngày, chạng vạng, đêm. Chưa dựng lại video, theo lời user.

## 2026-12-24 (chiều, tiếp): nâng chất lượng ngôi nhà trong ban-do-3d

**User hỏi:** có cải thiện chất lượng ngôi nhà được không. Sau đó bảo không cần dựng lại video.

**Đã làm:** viết lại phần toà nhà và vật liệu trong `engine/styles/ban-do-3d/compose.html`: mặt tiền có trụ đá, khối kính nhô ra, ban công lùi; kính phản chiếu và có phòng bên trong; đèn đêm thưa; cột đèn đường; cây nhiều tán; nhà xung quanh có gờ mái. Cách dùng ghi trong `skills/ban-do-3d/SKILL.md`, mục "Làm nhà trông thật".

**Đã chạy thật:** ảnh tĩnh ở khoảng 15 mốc, cả ngày, đêm, lúc nhà mọc và lúc nhấc tầng, trên Linux. Chưa render trọn video, chưa chạy trên Windows. `savila-v1.mp4` vẫn là ngôi nhà cũ.

**Còn thiếu:** dáng nhà vẫn tự thiết kế, chưa theo phối cảnh thật của dự án.

## 2026-12-24 (chiều): chế độ "Ảnh mạng" ở tool làm nét

**Vấn đề:** user thử ảnh chế corgi 736×731 (nhoè chuyển động, nén nhiều lần): x4plus ra bết như sơn dầu, mất 101 giây.

**Đã chạy thật (Iris Xe):** cùng ảnh, x4plus 101 giây (bết); thu về 184px rồi x4 8 giây (rõ nhất); x4plus-anime 19 giây và animevideov3 5 giây (vẫn nhoè); thu về 368px 19 giây (lem hơn); thu về 256px 17 giây (rõ hơn hẳn bản cũ). Ảnh so sánh nằm ở scratchpad, không lưu repo.

**Đã làm:** thêm kiểu "Ảnh mạng, ảnh đã mờ": trình duyệt thu cạnh dài về 1/4, không dưới 256 px (`webInputSize`, `shrinkForWeb` trong `web/src/lib/shrinkImage.ts`), rồi gửi lên như ảnh thật; server không đổi. Vitest 13/13, tsc sạch.

**Thử tạo lại ảnh bằng AI (Kling):** Nano Banana chỉ cho hội viên; kling-image-v4_0 báo thiếu credit (tài khoản còn 2). Không bị trừ. User tự thử Gemini web.

**Bài học:** Real-ESRGAN không thêm được chi tiết đã mất; ảnh mạng bị phóng to sẵn thì phải thu về độ phân giải thật trước. Muốn "vẽ lại" phải dùng AI tạo ảnh (trả phí), và với ảnh BĐS có rủi ro bịa chi tiết.

## 2026-12-24 (chiều): tool làm nét có tiến độ %, dán ảnh, xoá ảnh, dừng

**User yêu cầu:** hiệu ứng ảnh hiện dần kiểu Gemini thay chữ "Đang làm nét...", tính % đến khi xong; dán ảnh từ nơi khác; nút xoá để đổi ảnh; nút dừng khi bấm nhầm.

**Đã làm:** server đọc dòng "12.50%" engine Real-ESRGAN in ra stderr (đã chạy thật trên Iris Xe, ảnh nhỏ in 0.00% rồi 50.00%), lưu theo ticket trình duyệt gửi kèm; `GET tools/upscale/progress/:ticket`, `POST tools/upscale/cancel/:ticket` (đang chờ lượt thì bỏ lượt, đang chạy thì giết engine qua AbortSignal, trả 409, không trừ credit). Web: khung `Developing` (ảnh mờ rõ dần theo %, vệt sáng quét chéo, thanh tiến độ, thời gian còn lại ước theo tốc độ), hỏi tiến độ mỗi giây, Ctrl+V dán ảnh, nút X xoá ảnh, nút Dừng thay nút Làm nét khi đang chạy.

**Đã chạy thật:** jest tools 16/16, Vitest UpscalePage 8/8, tsc server và web sạch, API watch nạp đủ route mới. Chưa xem tay hiệu ứng với ảnh thật.

## 2026-12-24 (chiều): thanh trượt so sánh ở tool làm nét

**Đã làm:** `web/src/pages/UpscalePage.tsx`, component `Compare`: kéo thẳng trên ảnh (pointer events) hoặc thanh bên dưới, hiện phần trăm hai bên (Trước N%, Sau M%), nút "Xem 100%" hiện ảnh đúng kích thước thật trong khung cuộn để soi độ nét. Thêm 2 khóa dịch `tool.upscale.zoomIn/zoomOut`.

**Đã chạy thật:** `tsc -b` sạch, Vitest UpscalePage 6/6 (thêm test thanh kéo đổi phần trăm). Chưa xem tay trên trình duyệt với ảnh làm nét thật.

## 2026-12-24 (chiều): lưu phong cách từ video mẫu

**User yêu cầu:** lưu phong cách từ video mẫu vào engine (ý học từ Dựng Đi, `research/doi-thu/dung-di.md`).

**Đã làm:** thư mục `engine/phong-cach/` (README + `skill-bds.json` lấy từ bản skill-bds-v3 đã duyệt giọng). Spec và `loi-doc.json` ghi `"phongCach": "<tên>"` thì `render.mjs`, `anh-tinh.mjs` lấy kiểu dựng và biến CSS, `am-thanh.py` lấy giọng mặc định; khóa ghi thẳng trong file luôn thắng. Kiểu `isometric` đổi cỡ chữ và 4 màu sang `var(--...)` có giá trị mặc định cũ. Skill `quy-trinh-video` thêm mục "Phong cách đã lưu" và bước 6.

**Đã chạy thật:** render đoạn 40–40,2 giây của skill-bds ba lần trên Windows: spec gốc, spec dùng phong cách (giống hệt từng điểm ảnh, PSNR vô cực), spec ghi đè chữ 110px và màu nhấn xanh (khung hình đổi đúng). Hàm gộp giọng thử riêng, không đọc giọng thật.

**Chưa làm:** các kiểu `can-ho`, `can-ho-bay`, `ban-do-3d` chưa đọc biến CSS. Chưa có lệnh tự rút phong cách từ kết quả `rea-video`; hiện viết tay file JSON.

## 2026-12-24 (chiều): nghiên cứu các kiểu bản đồ vệ tinh, viết lại skill ban-do-3d

**User nhận xét:** đánh giá rất cao video Savila, muốn nhiều kiểu bản đồ vệ tinh khác nhau, nghiên cứu trước chứ chưa làm video. Sẽ xin dự án có thật để không bị lặp. Hỏi vì sao nhà trong video mẫu trông thật.

**Đã làm:** viết lại `skills/ban-do-3d/SKILL.md` thành quy trình trọn vẹn (xin thông tin, chọn trong 9 kiểu, nguồn ảnh, các bước, làm nhà trông thật, lỗi đã gặp). Nghiên cứu ở `research/ban-do-ve-tinh/NGHIEN-CUU.md`. Thêm `engine/anh-tinh.mjs` để chụp ảnh tĩnh duyệt trước khi render; `render.mjs` chỉ thêm `export` cho hàm `chrome`.

**Đã chạy thật:** `anh-tinh.mjs` với mẫu savila trên Linux. Ảnh tĩnh thử kiểu dòng thời gian (Thủ Thiêm 2019 và 2026) và địa hình (Đà Lạt). Các kiểu 3, 4, 6, 7, 9 mới là ý tưởng.

**Bài học:** Google Earth không được dùng cho video quảng cáo bất động sản. Nhà của mẫu trông thật nhờ mặt tiền không đều, vật liệu, đèn đêm thưa, bóng mềm; muốn làm theo thì cần phối cảnh thật. Dòng ghi nguồn Sentinel phải là "Contains modified Copernicus Sentinel data <năm>"; video savila-v1 còn ghi kiểu cũ, sửa khi làm bản sau.

## 2026-12-24 (trưa): thử kiểu bản đồ 3D theo mẫu "Skill auto làm âm thanh + video BĐS"

**Đã làm:** kiểu mới `engine/styles/ban-do-3d/` (three.js, bay từ ảnh vệ tinh xuống thành phố 3D), `engine/ban-do.py` (tải nhà, đường, sông, ảnh vệ tinh, tính tuyến đường), `engine/hieu-ung.py` (tiếng gió, tiếng bật), skill `skills/ban-do-3d/SKILL.md`, mẫu `engine/samples/savila/` (savila-v1.mp4, 63,7 giây, 1080x1920). `render.mjs` thêm hai chỗ: đọc `spec.map` và chờ cảnh dựng xong.

**Mẫu gốc:** 109 giây, có nhạc, máy không nhận ra lời đọc nào. Nhịp: vệ tinh, vùng tô sáng, toà nhà mọc, tuyến đường, cảnh đêm, bóc tầng, bảng giá, câu hỏi kết. Lấy ý nhịp này, hình và lời tự làm. Chọn dự án Savila giống mẫu để so trực tiếp.

**Nguồn:** ảnh Copernicus Sentinel-2 (10 m), nhà và đường từ Overture Maps và OpenStreetMap (ODbL, phải ghi nguồn). Không dùng Esri. Số liệu Savila đối chiếu trên VnExpress, Tiền Phong, reb.vn: 2 tháp, 56 Sky Villa, 40 căn hộ thương mại, từ 184 triệu/m2, dự kiến bàn giao 9/2027. Bỏ các số chỉ có trong video mẫu (12 tầng, 274 m2, 50,4 tỷ).

**Còn là phỏng đoán:** vị trí lô đất suy từ mô tả trên báo và từ video mẫu. Dáng toà nhà tự vẽ, không theo phối cảnh. Chiều cao nhiều nhà xung quanh là đoán theo diện tích. 4,2 km tới chợ Bến Thành không xét đường một chiều.

**Đụng luật:** `video-bds` cấm vẽ nhà bằng code. Đây là bản thử theo mẫu user gửi, chờ user quyết có mở ngoại lệ không.

**Đã chạy thật:** render 1.910 khung trên máy Linux của Claude, không có card đồ hoạ, khoảng 1 đến 1,5 khung mỗi giây khi chạy 3 phần song song. Chưa chạy trên Windows.

**Bài học:** mặt đất phải để `transparent: false` với CustomBlending, nếu không sẽ vẽ đè lên nhà. Làm nhoè canvas một lần cho cả lớp, đừng làm từng nét. Nhãn trên bản đồ dễ đè tiêu đề, phải soi ảnh tĩnh từng đoạn trước khi render.

## 2026-12-24 (sáng): skill quy-trinh-video

**Đã làm:** đọc toàn bộ thread làm video trong project "skyreel" trên claude.ai, chép quy trình và lời nhắc chỉnh sửa vào `docs/QUY-TRINH-VIDEO-TU-CLAUDE-WEB.md`. Viết skill điều phối `skills/quy-trinh-video/SKILL.md`: các bước từ mổ xẻ mẫu, bản thử không tiếng, giọng, sửa theo nhận xét; bảng chọn đường làm (video-bds, isometric, giong-doc); bảng nhận xét thường gặp.

**Kiểm:** cho một agent đọc skill và áp vào 2 tình huống (video mẫu bản đồ 3D, nhận xét "nhạc to, đoạn giữa dài"). Tìm ra 9 chỗ hổng; đã vá: xin dữ liệu thật cho video BĐS, hỏi khi nhận xét mơ hồ, lưu phiên bản spec, trộn lại không đọc lại giọng, dòng "nhạc to" và "dài dòng", bản đồ 3D chưa có đường làm, kiểm việc dở trên claude.ai. Chưa chạy skill trên việc thật.

**Còn mở:** nhà khối 3D trên bản đồ có được phép không (đụng luật video-bds); môi trường Windows cho render và giọng.

## 2026-12-23 (khuya, tiếp): đổi giọng đọc cho video giới thiệu skill (v2)

**User chê v1:** giọng nữ thiếu năng lượng, ngắt quãng ở chỗ chuyển cảnh, có chữ không rõ. Phần hình và chuyển cảnh thì ưng. Muốn giọng trẻ, năng động.

**Đã làm:** đổi từ Supertonic 3 sang VieNeu-TTS v3 Turbo (Apache 2.0, chạy trên máy), giọng nam "Adam bựa". Viết lại lời sôi nổi hơn. Mỗi đoạn đọc liền một hơi thay vì ghép từng câu, nghỉ giữa hai đoạn còn khoảng 0,3 giây. Nhạc nền nhanh hơn, có trống nhẹ. Thêm skill `skills/giong-doc/SKILL.md`. Video: `engine/samples/skill-bds/skill-bds-v2.mp4`, 89,8 giây.

**Đã chạy thật:** so 12 giọng VieNeu và 2 giọng Edge (kiểu "trẻ trung" của ai-office). Máy nghe lại (faster-whisper large-v3-turbo) lời v2: sai 5/329 từ. Chỗ nghỉ dài nhất trong giọng khoảng 0,5 giây. Chưa có người nghe duyệt.

**Bài học:** `vieneu` 3.9.0 hỏng với `tokenizers` 1.0, phải dùng bản dưới 1. Bảng Whisper small của sherpa-onnx cắt cụt câu dài, dùng faster-whisper và đưa mảng numpy vào. Dịch vụ Edge hay ngắt kết nối, phải thử lại.

## 2026-12-23 (khuya, tiếp): video 90 giây giới thiệu skill, có giọng đọc

**Đã làm:** `engine/samples/skill-bds/` (loi-doc.json, spec.json, giong.wav, tieng.wav, skill-bds-v1.mp4, 90,4 giây, 1080x1920). Tám đoạn nằm trên một sân khấu, máy quay đi theo con đường nối các bệ, không cắt cảnh. Ý "toà nhà mọc lên" và "từ trên cao vào trong nhà" học từ hai bản quay màn hình trong `docs/video`; hình tự vẽ.

- `engine/am-thanh.py` (mới): đọc loi-doc.json, tạo giọng + nhạc nền tự tổng hợp, ghi mốc thời gian vào spec.json.
- `engine/styles/isometric/compose.html`: thêm phụ đề, mốc thời gian theo lời đọc ("anh+1.5"), máy quay trôi liên tục, và các vật mới (ảnh, điện thoại, sách, robot, toà nhà mọc, cần cẩu, khu đất, căn hộ cắt mở, đoạn phim, bảng kịch bản, máy bay quay).
- `engine/render.mjs`: thêm ghép tiếng khi spec có `audio` (tắt bằng `--mute 1`).

**Đổi giọng (Vbee hoặc tự thu):** đặt file vào `giong/<id đoạn>-<số câu>.wav` cạnh loi-doc.json, chạy lại am-thanh.py rồi render. Hình tự khớp theo độ dài mới.

**Đã chạy thật:** render 2.712 khung, chia 4 phần chạy song song, 3 phút 19 giây trên máy Linux của Claude. Đo YDIF: không có khung nào đứng yên. Cho máy nghe chữ (Whisper) nghe lại giọng: ra gần đúng toàn bộ lời. Chưa có người nghe duyệt, chưa chạy trên Windows.

**Giấy phép:** giọng là Supertonic 3, mã MIT, model OpenRAIL-M. Mới đọc trong README, cần đọc LICENSE gốc của model trước khi dùng cho sản phẩm.

## 2026-12-23 (khuya, tiếp): bản thử đầu tiên của kiểu isometric

**Đã làm:** thêm kiểu `engine/styles/isometric/compose.html` (SVG tự vẽ, một sân khấu, máy quay di chuyển) và mẫu `engine/samples/vay-mua-nha/` (spec.json + vay-mua-nha-v1.mp4, 31 giây, 1080x1920, không tiếng). `render.mjs` giữ nguyên. Cú pháp spec ghi ở đầu compose.html. Font Be Vietnam Pro nằm sẵn trong `fonts/`, không cần mạng.

**Đã chạy thật:** render 930 khung hết 2 phút 47 giây trên máy Linux của Claude, soi ảnh tĩnh các cảnh. Chưa chạy trên máy Windows này.

**Số liệu:** vay 2 tỷ, 20 năm, 10%/năm cố định, gốc trả đều. Tháng đầu 25 triệu (lãi 16,67 + gốc 8,33); tổng lãi 2.008 triệu; trả sớm 200 triệu ngay từ đầu còn 1.627,5 triệu, bớt 381 triệu, hết nợ sau 18 năm. Chưa tính phí trả nợ trước hạn. Lãi 10% là giả định, chọn theo tin tháng 8/2026 (DKRA: 10,9%/năm ở 11 ngân hàng).

**Bài học:** bệ phía trước dễ đè lên vật đứng trên nó, phải chỉnh `order`. Dòng xu đi qua toà nhà thì tăng `hop` cho xu bay qua mái.

## 2026-12-23 (khuya, tiếp): phân tích mẫu isometric học hệ điều hành

**Đã làm:** mổ xẻ video mẫu user gửi, ghi ở [research/hoc-he-dieu-hanh-3d/PHAN-TICH.md](../research/hoc-he-dieu-hanh-3d/PHAN-TICH.md). Chưa dựng video nào.

**Kết quả đã kiểm:** mẫu là quay màn hình trang web, hình là SVG isometric (0 canvas), không phải 3D thật. Đề xuất thêm kiểu `isometric` vào engine, chưa viết.

**Bài học:** `drawtext` của ffmpeg bản này sập vì thiếu cấu hình font. faster-whisper đọc file bị lỗi `metadata_errors`, nạp WAV bằng numpy rồi truyền mảng vào thì chạy.

## 2026-12-23 (tối muộn): tool làm nét ảnh

**Đã làm:** tool lẻ đầu tiên tính credit, theo thiết kế `docs/superpowers/specs/2026-12-23-tool-lam-net-anh-design.md` và kế hoạch `docs/superpowers/plans/2026-12-23-tool-lam-net-anh.md`.
- Engine Real-ESRGAN bản gốc xinntao tải vào `engine/bin/realesrgan/` (gitignore `engine/bin/`), kèm `licenses/Real-ESRGAN-LICENSE.txt`.
- Server: module `server/src/modules/tools/` với `GET /tools/upscale/quote` và `POST /tools/upscale` (trả PNG). Mỗi lúc một engine chạy, kiểm tra credit lại trong hàng đợi, chỉ trừ khi thành công (`updateMany` có điều kiện, sổ `CreditTx` reason `tool:upscale`).
- Web: trang `/cong-cu/lam-net` (mục nav Công cụ), so sánh trước/sau bằng thanh kéo, Tải về PNG, Lưu vào Tệp bản JPEG nén ≤ 3840 px.
- Ghi chú nghiên cứu framework edit video và 13 ý tưởng tool: `docs/CONG-CU-EDIT-VIDEO-WEB.md`.

**Đã chạy thật:** server test 31/31, web test 174/174 (chạy `--maxWorkers=2`; chạy song song mặc định thì 19 test timeout do máy quá tải), tsc sạch cả hai. Qua API: tài khoản 0 credit bị 402, ảnh hỏng bị 400 không trừ, ảnh phòng khách 170×86 ra PNG 680×344 trong khoảng 10,7 s và trừ đúng 1 credit. Trên giao diện (Playwright, tab riêng): làm nét, so sánh, số dư giảm, dòng kích thước đúng. Credit thử cộng tay 3 cho tài khoản mẫu local (sổ ghi `admin:local-test`).

**Chưa kiểm:** nút Lưu vào Tệp với dự án thật (tài khoản mẫu chưa có dự án nên nút đúng là đang khoá); chạy trên Linux/production.


## 2026-12-23 (khuya): dựng thử bản ghép vệ tinh + Kling

**Đã làm:** engine/samples/ghep/ghep-v1.mp4 (không đẩy lên repo): cảnh vệ tinh Peninsula, chuyển cảnh đẩy xuyên tự viết (zoomin của ffmpeg phóng vào chấm ghim làm khung phủ xanh), chuỗi clip Kling của user, chữ PENINSULA nằm sau tháp (mask rembg isnet từng khung) trong 2,7 s đầu, khung giá trên nền sảnh làm mờ. Kèm style thử engine/styles/can-ho-bay (2.5D bằng Depth Anything V2), phân tích hướng mới ở research/huong-moi/PHAN-TICH.md.

**Kết quả:** chỉ soi ảnh từng đoạn, chưa có giọng. User dừng việc dựng video: tập nghiên cứu trước, không vội.

**Bài học:** mask tháp kính bị nhòe khi máy quay lại gần, chữ sau tháp chỉ giữ được lúc tháp còn xa. ffmpeg bản này không nhận `-vsync`, dùng `-fps_mode passthrough`.

## 2026-12-23 (tối): khoanh phòng, cửa sổ sửa video, sửa lỗi kẹt 20%

**Đã làm:**
- Khoanh phòng trên layout (`web/src/components/RoomBoxes.tsx`): khách kéo một ô quanh từng phòng, ô lưu theo tỉ lệ 0..1 vào `spec.rooms[].box`, bấm "Lưu và làm lại video" (PUT spec, không tốn credit).
- Cửa sổ sửa video `/video/:id/sua` (`web/src/pages/VideoEditorPage.tsx`), mở từ nút "Mở trong editor" trên trang video: danh sách cảnh bên trái (bấm thì video nhảy tới đầu cảnh, tính bằng `web/src/lib/videoScenes.ts`, khớp thời lượng trong compose), video 9:16 ở giữa, ô sửa chữ của cảnh bên phải (vệ tinh, phối cảnh, mặt bằng, tên phòng + khoanh phòng, giá + thông số).
- Lỗi tiến độ đứng 20% khi ghép cảnh: `prisma.videoJob.update()` trả PrismaPromise lười, `void this.set(...)` không gọi `.then()` nên lệnh không bao giờ xuống DB. Đổi `set()` thành async và thêm `tick()` bắt lỗi.

**Đã chạy thật:**
- Job Peninsula làm lại với 4 ô phòng: soi khung cảnh tour phòng, ô sáng đúng phòng khách, bếp, phòng ngủ, phòng tắm. Ảnh phòng bên dưới lệch nhãn do lúc test gửi ảnh sai thứ tự, engine không lỗi.
- Tái hiện lỗi 20% qua API (đứng 20% suốt 4 phút trong khi engine đã chụp 528 khung); sau khi sửa, phần trăm chạy 29, 33, 42, 46.
- Test web 167/167, test server video-jobs 21/21, tsc sạch. Cửa sổ sửa video chưa mở thử trên trình duyệt.

**Bài học:** với Prisma, đừng `void` một truy vấn; phải await hoặc gọi trong hàm async.

## 2026-12-23 (tiếp): cảnh vệ tinh nhanh, hết răng cưa

**Đã làm:** `engine/satellite.mjs` chụp ảnh vệ tinh tĩnh theo từng mức zoom nguyên (z10 đến z18) ở mật độ 2x (2160x3840). Cảnh vệ tinh trong `engine/styles/can-ho/compose.html` ghép các ảnh này kiểu kim tự tháp trên canvas: mức thô làm nền, mức mịn hơn đặt giữa khung, mép làm mờ. Server tự chụp khi prompt có dòng "Toạ độ" (bước "Quay vệ tinh"), lỗi mạng thì bỏ cảnh vệ tinh, video vẫn làm tiếp. Prompt mẫu trên web có thêm dòng toạ độ (không bắt buộc).

**Đã chạy thật:**
- Chụp 9 mức zoom cho Peninsula Đà Nẵng mất 31 giây; bake cũ (180 khung MapLibre) mất khoảng 30 phút.
- Job thật qua API (khachhang, 7 ảnh + prompt có toạ độ): DONE sau khoảng 7 phút, MP4 24,3 giây, mở đầu bằng cảnh bay từ vệ tinh. Soi khung gốc lúc hạ cánh: mép đường mịn, không răng cưa.
- Test server 21/21, test web 159/159.

**Bài học:**
- Răng cưa ở video đầu có hai nguồn. Một là MapLibre vẽ đúng 1080x1920 ở zoom lẻ. Hai là ảnh Esri ở z11 đến z13 (ven biển Việt Nam) có lớp phủ biển mép bậc thang, ngay trong tile chứ không do khâu ghép. Cách sửa: bỏ hẳn z11 đến z13 (`SAT_BAD_LEVELS`), giữ z10 làm nền.
- Đoạn zoom 11 đến 13 vì thế chỉ nét ở giữa, rìa mờ do z10 bị phóng lên. Lúc bay nhanh thì khó thấy, nhưng nếu khách chê thì phải tìm nguồn ảnh khác cho các mức này.

**Chưa kiểm:** vị trí trong đất liền (không có biển) xem z11 đến z13 có sạch không, để khỏi bỏ mức thừa; ô sáng khoanh phòng chưa chạy với agent rule (không có box).

## 2026-12-23 (tiếp): web app xong đợt editor (Task 9 đến 14)

**Đã làm:** editor trong `web/` theo kế hoạch [2026-12-23-web-app.md](superpowers/plans/2026-12-23-web-app.md): khung editor và bố cục co giãn (Task 9), timeline 5 track với chương và cờ hạ cánh (10), xem trước MapLibre + HUD bay + thẻ (11), cột Nguồn: bản đồ, ảnh, kiểu thẻ, âm thanh, tô khu đất bằng terra-draw (12), bảng Thuộc tính theo ngữ cảnh (13), tài liệu (14). Mọi chữ có tiếng Việt và tiếng Anh.

**Đã chạy thật:**
- `npm test` 27 file / 138 test pass, `npm run build` không lỗi.
- Trên trình duyệt (1536x695 và 1920x1080): tìm "sân bay Long Thành" ra kết quả thật từ Nominatim; đo đường qua OSRM ra 22 phút, tuyến vẽ trên bản đồ; tô khu đất 4 góc, Enter lưu thành clip V2; bảng Thuộc tính cho thẻ chữ, cảnh bản đồ, hạ cánh, clip ảnh, khu đất, nhạc; phát video theo thời gian thật; hiệu ứng mây lúc hạ cánh.

**Chưa kiểm:** kéo ảnh thật từ thư viện vào track V1 (chỉ có test logic); tiện ích quanh vị trí demo 2 km trả 0 kết quả, chưa thử chỗ khác; tắt mạng thật để xem báo lỗi; nghe thử âm thanh (chưa có file nhạc); xuất video (chỉ báo đang hoàn thiện).

**Bài học:**
- Lần chạy test đầu tiên sau khi thêm thư viện mới hay lỗi "Invalid Chai property" hàng loạt; chạy lại thì pass. Chưa rõ nguyên nhân, nghi do Vite tối ưu lại deps.
- MapLibre trong Vite dev phải chỉ rõ worker (`setWorkerUrl`), và không gắn class định vị thẳng lên div của map vì CSS `.maplibregl-map` đè `position`.

**Tiếp theo (user, 2026-12-23):** hoàn thành web rồi dành thời gian còn lại làm video.

## 2026-12-23 — Ngày 2: gom 6 mẫu motionsites

**Đã làm:** gom 6 mẫu BĐS của motionsites vào `research/`, tổng hợp ở [research/TONG-HOP.md](../research/TONG-HOP.md).

- 3 mẫu miễn phí có prompt + bản dựng lại (cliff-house-build, lumen-roof-hero, bakery-tour). Bản dựng lại **chỉ kiểm cú pháp, chưa chạy trên trình duyệt**.
- 3 mẫu trả phí (villa-tour, cabin-tour, construction-firm): chỉ phân tích từ video xem trước, suy ra từ hình.

**Bài học → skill (v0.2):** thêm 2 luật lấy từ prompt bakery-tour — bảng tốc độ 17 điểm mỗi clip (bổ sung luật 2), bỏ khung lặp 1 khung/giây (luật 7). Hai luật này đọc từ prompt, **chưa tự đo trên clip của mình**.

**Định hướng (user, 2026-12-23):** việc chính là làm ra video hiệu quả; skill là việc đi kèm, ghi lại từ video thật đã làm.

## 2026-12-22 — Ngày 1: mổ xẻ mẫu Halden Peaks

**Đã thử (chạy thật):** dựng lại trang motionsites "Alpine Tower Ride" theo prompt gốc, chạy trên trình duyệt, chụp 8 mốc thời gian. Chi tiết: [research/halden-peaks/PHAN-TICH.md](../research/halden-peaks/PHAN-TICH.md).

**Kết quả:**
- Hiệu ứng "camera bay" = 7 ảnh mốc + 5 clip AI, clip *c* bắt đầu đúng ảnh *c*, kết thúc đúng ảnh *c+1*. Không phải 3D.
- Phần cuộn chỉ là điều khiển; bản chất là dòng thời gian 10 s → làm video được.
- Lỗi của mẫu: toà nhà cảnh đầu và cảnh cuối là hai toà khác nhau; chữ ghi 48 tầng, ảnh chỉ ~15 tầng.

**Bài học → skill:**
1. Phải khoá hình dáng công trình bằng ảnh tham chiếu cố định cho mọi lần tạo.
2. Số liệu phủ bằng code, không để AI vẽ.
3. Đoạn chuyển cảnh "vô lý" (xuyên trần) che bằng chuyển động nhanh + nhoè.

**Công cụ (đã kiểm tra, không tốn credit):** Kling MCP có `image_to_video` với `first_image` + `tail_image`; bản v4.5 preview ra 9:16, tới 45 s; bản v4.0 nhận tới 10 keyframe. Tài khoản: gói thường, 2 credit.

**Đo thêm (chạy thật):** tốc độ từng khung của 5 clip gốc. Clip nào cũng dừng hẳn ở khoảng 9 khung cuối, nên ghép thẳng thành video sẽ khựng. Số liệu ở PHAN-TICH.md mục 7.

**Sửa skill (v0.1):** thêm "Luật chuyển cảnh mượt", luật không vẽ nhà/người bằng code, hai cách tạo clip bằng Kling, kịch bản mẫu chung cư 68 tầng. Kịch bản và prompt mới là giả định, chưa tạo clip nào.

**Còn mở:** khách có chấp nhận đoạn bay AI tự vẽ không; nạp credit hay tìm công cụ khác.
