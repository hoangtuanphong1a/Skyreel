# Phong cách đã lưu

Mỗi file `<tên>.json` ở đây giữ lại "gu" của một video mẫu đã duyệt, để video sau làm giống mà không phải nhắc lại từng thông số.

| Khóa | Nghĩa |
|---|---|
| `ten` | Tên phong cách, trùng tên file |
| `nguon` | Video mẫu lấy phong cách (file trong repo hoặc link) |
| `kieu` | Kiểu dựng trong `engine/styles/` dùng khi spec không ghi `style` |
| `ghiChu` | Mô tả bằng lời: màu, nhịp cảnh, giọng, những thứ chưa thành thông số |
| `chu` | Biến CSS gộp vào `SPEC.css` (cỡ chữ, màu). Hiện chỉ kiểu `isometric` đọc các biến này |
| `giong` | Mặc định cho `loi-doc.json`: `engine`, `voice`, `tempo`, `sectionGap`, `music`, `takes`, `say` |

Dùng: thêm `"phongCach": "<tên>"` vào cả `spec.json` (hình) và `loi-doc.json` (giọng). Khóa ghi thẳng trong hai file đó luôn thắng phong cách, nên muốn đổi một chi tiết cho riêng video này thì ghi đè tại chỗ, không sửa file phong cách.

Biến CSS của `isometric`: `--cap-h1`, `--cap-p`, `--sub`, `--chip`, `--note` (cỡ chữ) và `--nen`, `--muc`, `--nhan`, `--phu` (màu nền, chữ, nhấn, chữ phụ).
