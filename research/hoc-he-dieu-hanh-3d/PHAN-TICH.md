# Phân tích mẫu: học hệ điều hành bằng animation isometric

Nguồn: video user gửi trong `docs/` (117,98 giây, 1872x1078, 30 khung/giây). Chỉ để học cách làm, không dùng lại hình, chữ hay mã của họ.

## Kết luận

Video là bản quay màn hình một trang web có thật: `os-visualized.vercel.app` (ghi "designed by @DilumSanjaya"). Người quay bấm qua các bài, không có dựng phim.

Phần hình trông như 3D nhưng là **SVG vẽ theo phép chiếu isometric**. Đã mở trang để đo: 0 thẻ canvas, một SVG chính có 2.474 phần tử. Không có Three.js/Blender/clip AI ở phần hình của trang vừa kiểm (bài 1).

## Điều đã kiểm và điều còn đoán

| Điều | Mức chắc chắn |
|---|---|
| Quay màn hình trang web | Đã thấy: con trỏ chuột, tooltip, thanh địa chỉ ở góc dưới |
| Hình là SVG, không phải WebGL | Đã đo trên trang, bài 1 |
| Không có lời đọc | Whisper không ra lời thuyết minh. Chỉ nghe ra vài câu như tiếng Tây Ban Nha ở 4,8 đến 16,9 giây, độ tin ngôn ngữ 0,17 |
| Âm thanh là nhạc nền có lời hát | Suy đoán từ kết quả trên, chưa có người nghe lại |
| AI viết mã trang web | Chỉ theo tiêu đề bài đăng, chưa kiểm được |

## Nội dung theo thời gian

| Giây (khoảng) | Bài | Hình chính |
|---|---|---|
| 0 đến 16 | What Is an Operating System? | Khối OS ở giữa, 5 bệ xung quanh, camera đẩy tới từng bệ |
| 16 đến 32 | Inside the Computer | Bo mạch, CPU, RAM, tháp tốc độ bộ nhớ |
| 32 đến 42 | Interrupts | Băng lệnh chạy qua CPU, bảng vector, ô tìm kiếm |
| 42 đến 60 | Multicore & Thread Pools | Quân cờ là luồng, cột so tốc độ, băng chuyền |
| 60 đến 74 | Scheduling | Hàng chờ có dây chắn, quầy điều phối |
| 74 đến 90 | Race Conditions, Deadlocks | Bộ đếm chung, ngã tư kẹt xe, đồ thị vòng |
| 90 đến 112 | Memory, I/O | Thanh nhớ, bo mạch, đường đi của một yêu cầu đọc |
| 112 đến 118 | Quay về bài 1 | Cảnh mở đầu |

## Vì sao cuốn

1. **Mỗi khái niệm là một đồ vật.** Luồng là quân cờ, hàng chờ là dây chắn, deadlock là ngã tư kẹt xe.
2. **Một sân khấu, camera di chuyển.** Đổi ý thì đẩy máy sang bệ khác, ít khi cắt cảnh.
3. **Vật xuất hiện theo thứ tự.** Bệ hiện mờ, viền cam nháy, đồ vật hiện dần, nhãn hiện sau.
4. **Luôn có thứ đang chạy.** Chấm sáng chạy theo dây, đồng hồ quay, gói hàng trên băng chuyền.

## Công thức hình

- Mặt đáy là hình thoi, mọi vật cùng một góc nhìn.
- Mỗi khối 3 mặt, 3 sắc độ: trên sáng nhất, hai bên đậm dần. Viền tối mảnh, góc bo.
- Nền kem, lưới mờ; một màu nhấn; màu phụ chỉ để phân biệt đối tượng.
- Chữ nằm nghiêng theo mặt khối.

## Khác gì khi làm thành video

- Mẫu là trang web ngang, chữ nhỏ, khó đọc trên điện thoại. Video dọc phải bỏ thanh bên, bảng chữ và nút bấm, chỉ giữ sân khấu và một câu ngắn mỗi cảnh.
- Mẫu lướt qua nhiều bài nên không dạy trọn ý nào. Video nên chỉ giải thích **một** câu hỏi.
- Cần lời đọc hoặc phụ đề để tự hiểu được.

## Cách làm đề xuất trong SkyReel

Thêm một kiểu video `engine/styles/isometric/compose.html`. `engine/render.mjs` đã có sẵn cơ chế: đọc `spec.json`, gọi `window.seek(t)` cho từng khung, ghép MP4 1080x1920. Phần phải viết mới:

1. Bộ đồ vật SVG tự vẽ: bệ, khối, dây nối, quân cờ, màn hình, cột số liệu.
2. Lệnh cảnh trong spec: hiện vật, đẩy camera, chạy chấm theo dây, hiện chữ.
3. Lời đọc và nhạc.

Agent chỉ điền spec nên hợp hướng "người dùng nói là ra video". Không tốn tiền API cho phần hình. Chưa viết và chưa render thử, nên thời gian render chưa biết.
