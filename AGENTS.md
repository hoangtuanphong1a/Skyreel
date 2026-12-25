# SkyReel — hướng dẫn cho agent (Codex, Gemini, Claude…)

Dự án gồm hai phần: bộ skill làm video (`skills/`) và web app (`web/`).

- Web app: `cd web && npm install && npm run dev`. Test `npm test`, build `npm run build`. Đọc `web/README.md` trước khi sửa; kiểm tay theo `web/docs/use-cases.md`.

- Skill nằm trong `skills/<tên>/SKILL.md`. Đọc skill phù hợp với việc được giao rồi làm theo.
- Hiện có: `skills/video-bds/SKILL.md` (video bất động sản từ ảnh dự án, bản nháp v0), `skills/giong-doc/SKILL.md` (giọng đọc tiếng Việt cho video), `skills/ban-do-3d/SKILL.md` (video bản đồ vệ tinh: 20 kiểu, từ xin thông tin dự án tới dựng thành phố và nhà 3D), `skills/video-san-pham/SKILL.md` (video 30 giây quảng bá sản phẩm, dựng 3D bằng Blender), `skills/quy-trinh-video/SKILL.md` (điều phối: từ video mẫu, bản thử, giọng, tới sửa theo nhận xét).
- Sau mỗi lần làm, ghi kết quả vào `docs/NHAT-KY.md` (mục mới ở trên cùng): đã thử gì, đã chạy thật hay chỉ giả định, bài học, sửa skill chỗ nào.
- `research/` là phân tích mẫu của người khác: chỉ để học, không dùng lại ảnh/video trong đó.
- Mọi lần tạo ảnh/video bằng dịch vụ trả phí: chốt kịch bản và hỏi người dùng trước.
- SkyReel là sản phẩm thương mại. Trước khi đưa engine làm nét/phục chế ảnh (hoặc thư viện, model AI nào) vào dự án, đọc `docs/GIAY-PHEP-LAM-NET-ANH.md`: không dùng Waifu2x-Extension-GUI, không dùng CodeFormer; dùng Real-ESRGAN và kèm LICENSE.
