# SkyReel — hướng dẫn cho agent (Codex, Gemini, Claude…)

Dự án gồm hai phần: bộ skill làm video (`skills/`) và web app (`web/`).

- Web app: `cd web && npm install && npm run dev`. Test `npm test`, build `npm run build`. Đọc `web/README.md` trước khi sửa; kiểm tay theo `web/docs/use-cases.md`.

- Skill nằm trong `skills/<tên>/SKILL.md`. Đọc skill phù hợp với việc được giao rồi làm theo.
- Hiện có: `skills/video-bds/SKILL.md` (video bất động sản từ ảnh dự án, bản nháp v0).
- Sau mỗi lần làm, ghi kết quả vào `docs/NHAT-KY.md` (mục mới ở trên cùng): đã thử gì, đã chạy thật hay chỉ giả định, bài học, sửa skill chỗ nào.
- `research/` là phân tích mẫu của người khác: chỉ để học, không dùng lại ảnh/video trong đó.
- Mọi lần tạo ảnh/video bằng dịch vụ trả phí: chốt kịch bản và hỏi người dùng trước.
