# SkyReel

Hệ thống biến **ảnh dự án** thành **video dọc có camera bay liền mạch**, đóng gói thành **bộ skill** để Claude, Gemini, Codex dùng được.

- Ngách 1: **bất động sản** — khách gửi ảnh dự án, ra video review dự án.
- Ngách 2 (sau): **review sản phẩm**.
- Đầu ra: video 9:16 cho TikTok, Facebook Reels, YouTube Shorts. Sau này thêm 16:9 cho YouTube.

Skill được "train" từng ngày: mỗi lần làm thử, ghi lại cái gì chạy, cái gì hỏng vào [docs/NHAT-KY.md](docs/NHAT-KY.md), rồi sửa skill.

## Web app

[web/](web/) là web app làm video từ bản đồ, ảnh và thẻ số liệu: editor kiểu CapCut + Premiere với timeline 2 chương Trên cao / Vào nhà, xem trước bằng MapLibre, tô khu đất, đo đường, bảng thuộc tính. Hiện chạy trên trình duyệt, chưa có backend, chưa xuất file video. Cách chạy: [web/README.md](web/README.md).

- Spec: [docs/superpowers/specs/2026-12-23-web-app-design.md](docs/superpowers/specs/2026-12-23-web-app-design.md)
- Kế hoạch: [docs/superpowers/plans/2026-12-23-web-app.md](docs/superpowers/plans/2026-12-23-web-app.md)
- Tình huống dùng: [web/docs/use-cases.md](web/docs/use-cases.md)

## Cấu trúc

| Đường dẫn | Chứa gì |
|---|---|
| [skills/video-bds/SKILL.md](skills/video-bds/SKILL.md) | Skill làm video BĐS (đang ở bản nháp v0) |
| [docs/NHAT-KY.md](docs/NHAT-KY.md) | Nhật ký train skill theo ngày |
| [research/](research/) | Mổ xẻ mẫu của người khác. Chỉ để học, **không dùng lại asset** |
| [research/TONG-HOP.md](research/TONG-HOP.md) | **Bảng tổng hợp 7 mẫu motionsites** + 5 kiểu video BĐS có sẵn khuôn |
| [research/halden-peaks/PHAN-TICH.md](research/halden-peaks/PHAN-TICH.md) | Phân tích mẫu motionsites "Alpine Tower Ride" |
| [web/](web/) | Web app (Vite + React) |
| [AGENTS.md](AGENTS.md) | Hướng dẫn cho Codex / Gemini / agent khác đọc skill |

## Đã chốt

- **Khách chỉ gửi ảnh.** Phần làm ảnh chuyển động, kịch bản, ghép, phủ chữ là việc của SkyReel.
- **Ảnh khách là gốc.** AI làm ảnh chuyển động, không vẽ lại công trình.
- **Số liệu không cho AI vẽ.** Số tầng, diện tích, giá, tiện ích phủ bằng code để luôn đúng.
- **Khung hình tạo dọc từ đầu**, không cắt từ ngang.
- Kỹ thuật nối cảnh: ảnh mốc + clip có khung đầu/khung cuối (xem phân tích Halden Peaks).

## Chưa chốt

- Khách có chấp nhận đoạn bay **AI tự vẽ thêm** giữa hai ảnh không, hay mọi khung phải đúng ảnh gốc?
- Công cụ tạo clip: Kling (có MCP sẵn, hỗ trợ khung đầu/cuối + 9:16; tài khoản đang còn 2 credit), hay công cụ khác.
- Cảnh mở đầu zoom vệ tinh (kiểu MapTake): nguồn ảnh vệ tinh.

## Bối cảnh

Gợi ý từ anh Phạm: nghiên cứu đối thủ trước, không cần to hơn, chỉ cần tối ưu hơn ở một mặt, đi nhanh. Mục tiêu cũ của nhóm là video tự động + tự động đăng bài; SkyReel thu hẹp vào ngách BĐS / review sản phẩm.
