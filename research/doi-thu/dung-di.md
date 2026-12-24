# Đối thủ: Dựng Đi (app dựng video BĐS bằng AI)

Nguồn: bài đăng của Nguyễn Duy trong nhóm Facebook "Vibe Code kiếm cơm", đăng 23/12/2026 lúc 06:58, đọc ngày 24/12/2026. Mọi thông tin dưới đây là **lời tự giới thiệu của tác giả**, mình chưa tải app và chưa kiểm chứng. Không tải bộ cài (file .exe chưa ký, phải bấm "Vẫn chạy" qua SmartScreen).

## Họ là gì

App desktop (Windows, Mac) tên Dựng Đi, tên bộ cài là EditorLo. Miễn phí. Phát hành qua GitHub release, cộng đồng trong nhóm Zalo khoảng 400 người. Tác giả tự vibe code, cập nhật theo góp ý hằng ngày. Thông điệp chính: "dùng AI miễn phí vẫn ra video đẹp, không cần mua gói trả phí".

## Tính năng họ nêu

| Nhóm | Họ nói có | SkyReel hiện có |
|---|---|---|
| AI hiểu lời | Đọc từng câu thoại, xem từng ảnh, chọn cảnh khớp nghĩa; sửa bằng lời: "chữ to hơn", "bỏ cảnh thứ 3", "giảm nhạc nền" | Agent sửa video bằng lời (đang tắt, tính credit) |
| Motion graphic từ kịch bản | Dán kịch bản là ra video: chữ, hình minh hoạ, biểu đồ, số liệu chuyển động. 2 phong cách, 500 hình minh hoạ 12 chủ đề, 13 giọng Việt miễn phí | Kiểu isometric (vay mua nhà, skill-bds), giọng VieNeu |
| Talking head | Thả clip nói chuyện: tự cắt chỗ vấp, ghép tư liệu, phụ đề nhấn từ khoá, 3 phong cách chữ | Chưa có |
| Bản đồ vệ tinh 3D | Bay tới khu đất, khoanh ranh, vẽ metro, vành đai, xe chạy, toà nhà 3D. Đối chiếu ảnh quy hoạch với vệ tinh để gợi ý ranh đất, người dùng xác nhận. 119 hiệu ứng bản đồ, gắn logo, tên, hotline | Hiệu ứng vệ tinh (đã duyệt), skill ban-do-3d (mẫu Savila) |
| Học theo video mẫu | Đưa clip TikTok mẫu, app học nhịp cắt, kiểu chữ, hiệu ứng rồi lưu thành phong cách dùng lại | Skill rea-video + quy-trinh-video (làm tay qua agent, chưa lưu thành phong cách) |
| Kho 3D | 334 mô hình: 61 công trình, 273 vật thể (sổ hồng, chìa khoá, tiền, vàng, biểu đồ tăng giá) | Đồ vật SVG tự vẽ, ít |
| Studio kiểu CapCut | Timeline nhiều lớp, 90 mẫu chữ BĐS, phụ đề tự động, bộ lọc, kho âm thanh, khử ồn, tự hạ nhạc khi có giọng; nhắn AI sửa trong Studio | Trang edit đơn giản; nghiên cứu timeline ở docs/CONG-CU-EDIT-VIDEO-WEB.md |
| Đăng bài | Xuất MP4 kèm thumbnail, tiêu đề, caption cho TikTok, Reels, Shorts; xuất tiếp khi bị gián đoạn | Chỉ MP4 |
| Chọn AI | AI chạy trên máy 0đ, Gemini miễn phí theo hạn mức, ChatGPT, Claude, khoá API (hiện số token), ElevenLabs | Claude qua server, tính credit |

## Đánh giá

**Điểm mạnh:**
- Đánh đúng nỗi đau tiền: miễn phí, AI chạy trên máy. Đây là đòn mạnh nhất với mô hình bán credit của SkyReel.
- Phủ rộng mọi loại video BĐS môi giới cần, trong một app.
- "Học theo video mẫu rồi lưu thành phong cách" là tính năng rất bán được.
- Bản đồ: đưa ảnh quy hoạch vào để gợi ý ranh đất, rồi bắt người dùng xác nhận. Cách này tránh AI tự bịa vị trí.
- Phát triển gần cộng đồng: nhóm Zalo, sửa theo góp ý từng ngày.

**Điểm yếu, rủi ro (suy đoán, chưa kiểm):**
- Bộ cài chưa ký số, phải bỏ qua cảnh báo bảo mật: khó vào doanh nghiệp, sàn môi giới lớn.
- Kho 500 hình, 334 mô hình 3D, 13 giọng: chưa rõ giấy phép thương mại.
- App desktop: máy yếu dựng chậm (AI trên máy, dựng 3D). Mình đo trên Iris Xe: dựng 91 giây video mất 20 phút.
- Bình luận chủ yếu là khen chung, chưa thấy video thật của người dùng để so chất lượng.

## SkyReel học được gì

1. **Sửa bằng lời ngắn** ("chữ to hơn", "bỏ cảnh 3", "giảm nhạc nền") là kiểu lệnh người dùng thật gõ. Đưa đúng các câu này vào bảng "Nhận xét thường gặp" của `skills/quy-trinh-video`, và dùng làm bộ test cho agent sửa video.
2. **Lưu phong cách từ video mẫu**: sau khi `rea-video` mổ xẻ mẫu, lưu kết quả thành một kiểu trong `engine/styles/` để lần sau chọn lại. Hiện mình làm lại từ đầu mỗi lần. Đã làm 2026-12-24: `engine/phong-cach/<tên>.json` (chữ, màu, giọng), video ghi `"phongCach"` là dùng lại; chưa tự rút từ kết quả `rea-video`.
3. ~~Gắn logo, tên, hotline môi giới lên video~~: bỏ (user 2026-12-24: không cần, tập trung vào mảng video).
4. **Ranh đất có người xác nhận**: thêm bước "gợi ý ranh, anh xác nhận" vào `skills/ban-do-3d`.
5. **Gói đăng bài**: xuất kèm thumbnail, tiêu đề, caption. Agent viết được, tốn ít.
6. **Định vị khác họ**: không đua "miễn phí, chạy trên máy". SkyReel là web, không cài đặt, chạy trên máy chủ (không phụ thuộc máy yếu), số liệu không bịa, giọng và tài sản có giấy phép rõ. Cân nhắc gói miễn phí giới hạn để không thua ngay ở giá.
7. Kho vật thể BĐS (sổ hồng, chìa khoá, tiền, biểu đồ) cho kiểu isometric: nên có bộ cơ bản tự vẽ.

## Chưa kiểm

- Chất lượng video thật của Dựng Đi.
- Con số 400 thành viên, 119 hiệu ứng, 334 mô hình: lời tác giả.
- App có thật sự chạy được AI trên máy với chất lượng như quảng cáo hay không.
