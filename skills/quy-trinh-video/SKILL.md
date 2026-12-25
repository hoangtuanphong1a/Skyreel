---
name: quy-trinh-video
description: Dùng khi anh gửi một video mẫu ("làm video kiểu này", "thử sức với video này"), giao làm video SkyReel mới (giới thiệu skill, giải thích khái niệm, quảng bá BĐS), hoặc nhận xét một bản video đã làm (chê giọng, chê nhịp, khen hình). Điều phối các bước và chọn skill con video-bds, giong-doc, kiểu isometric.
---

# Quy trình làm video SkyReel

> v0.1 (2026-12-24). Rút từ project "skyreel" trên claude.ai (bản ghi: `docs/QUY-TRINH-VIDEO-TU-CLAUDE-WEB.md`). Mỗi lần dùng, ghi kết quả vào `docs/NHAT-KY.md` rồi sửa file này.

## Nguyên tắc

Mỗi vòng chỉ đổi đúng thứ anh nhận xét. Thứ anh đã khen thì khoá lại.

## Trước khi bắt đầu

- **Xem mẫu đã làm.** Đọc `skills/quy-trinh-video/MAU-DA-LAM.md`: loại video đó đã có mẫu chưa, mẫu nào anh đã duyệt (làm chuẩn), mẫu nào đã bỏ (không lặp lại), và các quy luật chung về lời, giọng, độ dài. Làm xong mẫu mới thì thêm vào file đó.
- **Kiểm việc dở.** Xem `docs/NHAT-KY.md` và thư mục `engine/samples/`. Project "skyreel" trên claude.ai có thể đang làm cùng mẫu đó. Nếu thấy mẫu đã có người làm thì báo anh trước khi làm lại.
- **Video BĐS cần dữ liệu thật.** Trước khi dựng, xin anh: tên dự án, vị trí hoặc toạ độ, ảnh, số liệu, quyền dùng ảnh. Không tự chọn hay bịa dự án.
- **Nhận xét mơ hồ** (ví dụ "đoạn giữa dài"): nêu đoạn mình đoán kèm mốc giây, rồi hỏi một câu trước khi sửa. Anh đã nói rõ thì sửa luôn.

## Các bước

| Bước | Làm gì | Ra cái gì | Dừng chờ anh? |
|---|---|---|---|
| 1. Mổ xẻ mẫu | Có video mẫu thì chạy skill `rea-video` (công cụ chưa cài thì cài theo hướng dẫn của skill đó). Nếu là quay màn hình web thì mở trang đo xem SVG, canvas hay WebGL. Tự tổng hợp kết quả trong `out/` thành một file phân tích | `research/<ten-mau>/PHAN-TICH.md` | Có: báo mẫu làm thế nào, vì sao cuốn, đề xuất cách làm và 1–2 chủ đề, hỏi chọn chủ đề |
| 2. Chọn đường làm | Xem bảng "Chọn đường làm" bên dưới | Kiểu video + skill con | Không |
| 3. Bản thử không tiếng | Dựng hình và nhịp trước, chưa giọng, chưa nhạc | `engine/samples/<ten>/<ten>-v1.mp4` + `spec.json` | Có: hỏi hình và nhịp đã ưng chưa |
| 4. Lời + giọng + nhạc | Viết lời, đọc bằng skill `giong-doc`, canh hình theo tiếng, thêm phụ đề và nhạc | `<ten>-v2.mp4`, `loi-doc.json` | Có |
| 5. Sửa theo nhận xét | Tra bảng "Nhận xét thường gặp", sửa đúng phần bị chê, lên số phiên bản | `<ten>-v3.mp4` ... | Có |
| 6. Lưu | Video, spec, mã vào `engine/`, ghi `docs/NHAT-KY.md`. Anh duyệt hình và giọng thì lưu phong cách (xem "Phong cách đã lưu"). Chỉ commit khi anh bảo | `engine/phong-cach/<ten>.json` | |

Video giải thích hoặc giới thiệu skill: anh chưa chọn chủ đề mà bảo làm tiếp thì làm theo chủ đề mình đề xuất và nói rõ là đã tự chọn. Video BĐS: không tự chọn.

**Lưu phiên bản.** Trước khi sửa, chép `spec.json` và `loi-doc.json` của bản cũ thành `spec-v2.json`, `loi-doc-v2.json`. Script ghi đè các file này.

## Chọn đường làm

| Loại video | Hình lấy từ đâu | Skill / kiểu |
|---|---|---|
| Quảng bá, review dự án BĐS từ ảnh khách | Ảnh thật, clip AI có ảnh tham chiếu. Không vẽ nhà bằng code | `skills/video-bds` |
| Giải thích khái niệm, giới thiệu skill, công cụ (vay mua nhà, quy trình) | Đồ vật isometric tự vẽ bằng SVG, máy quay đi qua một sân khấu | `engine/styles/isometric`, mẫu `engine/samples/vay-mua-nha`, `engine/samples/skill-bds` |
| Cảnh mở đầu từ bản đồ vệ tinh | Ảnh vệ tinh có quyền dùng, không để AI vẽ bản đồ. `engine/satellite.mjs` hiện chỉ chụp ảnh tĩnh | Phần bản đồ trong `skills/video-bds` |
| Bản đồ vệ tinh, thành phố 3D bay vào dự án (kiểu mẫu dinhvanmedia), và 8 kiểu bản đồ khác trong skill | Ảnh vệ tinh Sentinel-2, bản đồ Overture Maps (giữ dòng ghi nguồn); toà nhà dựng bằng code (ngoại lệ anh đã duyệt 2026-12-24); có phối cảnh thật thì ưu tiên | `skills/ban-do-3d`, `engine/styles/ban-do-3d`, mẫu `engine/samples/savila` |

Kiểu isometric chỉ dùng để giải thích. Không dùng nó thay ảnh thật của dự án.

Chạy dựng hình:

```bash
node engine/render.mjs --spec engine/samples/<ten>/spec.json --out engine/samples/<ten>/<ten>-v1.mp4
```

## Công thức hình

- Mỗi khái niệm là một đồ vật: đồng xu là tiền, cột là tiền trả theo năm, toà nhà mọc lên từ bãi đất.
- Liền mạch: một sân khấu, máy quay đẩy tới từng chỗ theo một con đường nối các bệ, không cắt cảnh.
- Trên hình lúc nào cũng có thứ đang chuyển động.
- Dọc 1080x1920. Bản giải thích một câu hỏi dài 25–35 giây. Bản giới thiệu skill dài tối đa 90 giây; rút ngắn được nếu anh chê dài.
- Không đặt menu hay bảng chữ dày, vì khó đọc trên điện thoại.
- Hình tự vẽ. Không lấy hình, chữ hay mã của mẫu.

## Số liệu

Mọi con số đều phải tính thật và ghi rõ giả định ngay trong kịch bản, ví dụ "vay 2 tỷ, 20 năm, lãi giả định 10%/năm". Có số liệu thị trường thì ghi nguồn kèm tháng.

## Giọng đọc (mặc định, theo nhận xét của anh)

- Người trẻ, năng động, có năng lượng. Mặc định dùng `vieneu`, giọng `Adam bựa`.
- Đọc liền một hơi mỗi đoạn, không ghép từng câu. Chỗ chuyển cảnh không có khoảng lặng: máy quay đi sang cảnh mới khi câu cũ chưa hết.
- Lời sôi nổi: mở bằng câu hỏi hoặc chỗ đau, câu ngắn, nhạc nền nhanh.
- Kiểm bằng cách cho máy nghe lại và đếm số từ sai. Báo cho anh rằng mình không nghe được bằng tai.
- Báo giấy phép thương mại của giọng. Edge, Supertonic: chưa kiểm. VieNeu: Apache 2.0.
- Chi tiết chạy: `skills/giong-doc/SKILL.md`.

## Nhận xét thường gặp → sửa gì

| Anh nói | Sửa | Giữ nguyên |
|---|---|---|
| "chuyển cảnh, vật thể, bối cảnh tốt nhưng giọng chưa hợp" | Chỉ đổi giọng và lời. Canh lại thời gian hình theo tiếng mới | Hình, chuyển cảnh |
| "giọng bị ngắt quãng, lỗi khúc chuyển cảnh, không rõ tiếng" | Đọc liền hơi từng đoạn, giảm khoảng nghỉ giữa đoạn còn khoảng 0,3 giây | |
| "thiếu năng lượng, người xem mệt" | Giọng trẻ hơn, lời sôi nổi hơn, nhạc nhanh hơn | |
| "tìm skill X luôn" | Tìm skill có sẵn trên máy rồi trên mạng, kiểm giấy phép, không có mới tự viết vào `skills/` | |
| "nhìn cũng ổn" | Coi như hình đã duyệt, sang bước tiếp theo | Hình |
| "nhạc to át giọng" | Hạ `music` trong `loi-doc.json` (ví dụ 0.4 xuống 0.2). Chỉ trộn lại, không đọc lại giọng | Giọng, hình, lời |
| "đoạn X dài, lê thê" | Bỏ nguyên câu trong lời (cắt trên file giọng cũ, không đọc lại), sửa các `shots` trỏ tới câu đã bỏ. Hình đoạn đó ngắn theo, vẫn giữ kiểu hình | Giọng, kiểu hình, các đoạn khác |

### Lệnh sửa ngắn (kiểu người dùng thật gõ)

Người dùng hay gõ lệnh cụt kiểu "chữ to hơn", "bỏ cảnh 3", "giảm nhạc nền" (học từ app Dựng Đi, `research/doi-thu/dung-di.md`). Làm luôn, không hỏi lại, trừ khi lệnh trỏ tới thứ có nhiều cách hiểu (ví dụ có hai "cảnh 3"). Đếm cảnh theo thứ tự `sections` trong `spec.json`, bắt đầu từ 1.

| Lệnh | Sửa ở đâu (kiểu isometric) | Đọc lại giọng? |
|---|---|---|
| "chữ to hơn" / "chữ nhỏ lại" | Cỡ chữ đang viết cứng trong `engine/styles/<kiểu>/compose.html`: tiêu đề `.cap h1` 78px, dòng phụ `.cap p` 40px, phụ đề `#sub` 44px. Tăng hoặc giảm khoảng 15%. Phụ đề không được tràn 940px | Không |
| "bỏ cảnh N" | Xoá đoạn thứ N trong `sections` của `loi-doc.json`, xoá `captions` và `shots` trỏ tới đoạn đó trong `spec.json` | Không (đoạn khác dùng lại giọng đã lưu) |
| "bỏ câu này" / "bỏ câu ..." | Xoá câu trong `lines` của đoạn đó. Đoạn đó phải đọc lại vì đọc liền hơi cả đoạn | Đoạn đó |
| "giảm nhạc nền" / "tăng nhạc" | Đổi `music` trong `loi-doc.json` khoảng 0.1 mỗi lần | Không, chỉ trộn lại |
| "đọc nhanh hơn" / "chậm lại" | Đổi `tempo` khoảng 0.03 mỗi lần | Có, cả bài |
| "đổi giọng nữ" | Đổi `voice` (ví dụ `Ngọc Huyền`) | Có, cả bài |
| "sửa chữ X thành Y" | Sửa trong `lines` hoặc `captions` | Nếu sửa lời đọc thì đọc lại đoạn đó |

Sau mỗi lệnh: chạy lại `am-thanh.py` (nó tự dùng lại giọng đã lưu cho đoạn không đổi), render, rồi báo đã đổi gì. Ghép lại 90 giây trên máy yếu mất khoảng 20 phút; sửa nhỏ thì xem trước bằng `--from`/`--to` của `render.mjs`.

**Giữ giọng đã duyệt.** `engine/am-thanh.py` dùng lại giọng đã lưu trong `.giong-luu`. Nếu thư mục mẫu không có `.giong-luu`, chạy lại sẽ đọc lại toàn bộ giọng, nên trước đó phải cắt `giong.wav` thành từng đoạn theo mốc trong spec. Mức hạ nhạc khi có giọng (0.55) và nhịp nhạc (112) đang viết cứng trong code: muốn đổi thì sửa code và nói rõ với anh.

**Phong cách đã lưu.** Mỗi video được duyệt (hoặc mẫu anh gửi đã mổ xẻ ở bước 1) có thể lưu thành `engine/phong-cach/<ten>.json`: kiểu dựng, cỡ chữ và màu (khóa `chu`, biến CSS), giọng (khóa `giong`: engine, voice, tempo, sectionGap, music, takes, say) và một đoạn `ghiChu` tả bằng lời những gì chưa thành thông số (nhịp cảnh, cách chuyển). Video sau chỉ cần ghi `"phongCach": "<ten>"` trong cả `spec.json` và `loi-doc.json`; khóa ghi thẳng trong hai file đó thắng phong cách, nên đổi riêng cho một video thì ghi đè tại chỗ. Anh nói "làm giống video X" thì tìm phong cách của X trước; chưa có thì lưu từ video X rồi mới làm. Hiện chỉ kiểu `isometric` đọc biến chữ và màu; kiểu khác muốn dùng thì phải đổi CSS của kiểu đó sang `var(--...)`. Danh sách khóa ở `engine/phong-cach/README.md`.

Khi chưa chắc có nên đổi giọng không, gửi 4–5 file giọng mẫu cùng đọc một câu để anh chọn theo số.

## Mỗi lần giao video, báo đủ

1. Đường dẫn file, độ dài, khổ hình.
2. Nội dung theo từng đoạn, mỗi đoạn một dòng.
3. Đã đổi gì so với bản trước.
4. Những gì chưa kiểm: chưa nghe bằng tai, chưa chạy trên Windows, giấy phép giọng, chưa commit.
5. Một câu hỏi để anh duyệt.
6. Ghi `prompt.txt` cạnh file video trong `engine/samples/...`: một đoạn dán vào là làm lại được video cùng kiểu, chỗ cần đổi đặt trong `[...]`. Web dùng file này cho nút sao chép prompt.

## Còn mở (cần anh quyết)

- Môi trường Windows: chưa kiểm đủ `chrome-headless-shell` cho `render.mjs`. Giọng (`am-thanh.py`) đã chạy được trên Windows ngày 2026-12-24.

## Ranh giới

- Tạo clip hay ảnh bằng AI có tính phí (Kling...): hỏi anh trước.
- Không deploy. Không commit khi anh chưa duyệt.
- Cần tải model hoặc mở một tên miền mới (Hugging Face...): báo rõ tên miền và lý do.
- Không dùng lại tài sản của motionsites, Maptake, PT Film, CS2.
- Ghi nhớ hiện có: với video BĐS, anh mới duyệt hiệu ứng vệ tinh. Các kiểu khác chỉ là bản thử cho tới khi anh chốt.
