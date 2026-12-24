# Tool làm nét ảnh (tool lẻ tính credit): thiết kế

Ngày 2026-12-23. Trạng thái: chờ user duyệt.

## Ý định

SkyReel bán thêm các tool lẻ, dùng không cần tạo video, mỗi lần dùng trừ credit trong gói (ý tưởng từ trang exports của Maptake). Tool đầu tiên là làm nét ảnh. Lý do thực tế: ảnh khách có (tờ rơi, ảnh phòng chụp lại) thường nhỏ và mờ, làm video ra mờ. Khách làm nét xong dùng ảnh theo hai cách (user chốt): **tải về** dùng riêng, và **dùng làm ảnh tạo video**.

## Mục tiêu

- Trang `/cong-cu/lam-net`: tải 1 ảnh lên, chọn kiểu ảnh, bấm làm nét, xem trước/sau, tải về hoặc lưu vào Tệp.
- Server chạy Real-ESRGAN, trừ credit, ghi sổ `CreditTx`.
- Ảnh đã lưu vào Tệp chọn được như ảnh thường khi tạo video.

## Không làm (lần này)

- Ô "làm nét ảnh trước khi dựng" trong bước tạo video (user: để sau).
- Phục chế khuôn mặt (CodeFormer cấm thương mại, GFPGAN vùng xám, xem `docs/GIAY-PHEP-LAM-NET-ANH.md`).
- Xử lý nhiều ảnh một lượt, hàng đợi, lịch sử ảnh đã làm nét trên server.
- Landing page cho khách chưa đăng nhập.

## Không được xảy ra

- Trừ credit mà khách không nhận được ảnh (engine lỗi, quá thời gian): phải hoàn hoặc chỉ trừ khi thành công.
- Dùng bản engine đổi tên `*_waifu2xEX.exe` hay bất kỳ engine chưa ghi trong file giấy phép.
- Đẩy file engine nhị phân hoặc ảnh khách lên repo public.

## Ràng buộc

- Engine: `realesrgan-ncnn-vulkan.exe` bản gốc xinntao, đã tải vào `engine/bin/realesrgan/` (gitignore `engine/bin/`), kèm `licenses/Real-ESRGAN-LICENSE.txt`. Lệnh: `realesrgan-ncnn-vulkan.exe -i in.png -o out.png -n <model> -s 4`.
- Model: `realesrgan-x4plus` (ảnh thật, mặc định), `realesrgan-x4plus-anime` (minh hoạ, phối cảnh vẽ).
- Đã chạy thử trên máy dev: ảnh 170×86 lên 680×344 mất khoảng 9,6 s (GPU Intel Iris Xe qua Vulkan, phần lớn là khởi động).
- Web: Vite + React 19 + Tailwind v4 + Phosphor, i18n vi/en trong `web/src/i18n/dict.ts` (file CRLF). Không dùng `<select>` gốc, dùng `ui/Dropdown`. Không gạch dọc trước tiêu đề. Không dùng dấu `—`/`–` trong chữ giao diện.
- Server: NestJS 11 + Prisma 7, `JwtAuthGuard`. Credit: `User.credits` + `CreditTx` (`server/src/modules/video-jobs/credits.ts`).
- Thư viện Tệp lưu trong IndexedDB của trình duyệt, mỗi ảnh thuộc một dự án (`addAsset(projectId, file, label)` trong `web/src/api/assets.ts`).

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **A. Server làm nét + trang tool riêng (chọn)** | Credit do server giữ; đúng engine đã chốt giấy phép; dùng lại thư viện Tệp nên không sửa luồng tạo video | Production cần GPU (Vulkan) hoặc chịu chậm |
| B. Thêm ô làm nét trong bước tạo video | Tiện cho khách | Đụng luồng tạo video, khó tính credit theo ảnh. User: để sau |
| C. Làm nét trong trình duyệt (onnx web) | Không tốn máy chủ | Khách tải model hàng chục MB, máy yếu rất chậm, không trừ credit an toàn. Bỏ |

User chọn A, B để sau.

## Phần đã quyết

**Server (module mới `server/src/modules/tools/`)**
- `POST /api/v1/tools/upscale` (JWT), multipart: `image` (1 file jpeg/png/webp), `model` (`photo` | `art`, mặc định `photo`). Trả về file PNG đã làm nét (body nhị phân, `Content-Type: image/png`) kèm header số dư credit mới.
- `GET /api/v1/tools/upscale/quote`: trả giá credit hiện tại, số dư, giới hạn kích thước, để trang hiện trước khi bấm.
- Thứ tự: kiểm tra định dạng và kích thước, kiểm tra đủ credit, chạy engine trong thư mục tạm, thành công thì trừ credit và ghi `CreditTx` (reason `tool:upscale`), xoá thư mục tạm. Engine lỗi hoặc quá thời gian thì không trừ.
- Đường dẫn engine lấy từ `ENGINE_DIR` như `video-jobs.service.ts` (`<engine>/bin/realesrgan/realesrgan-ncnn-vulkan.exe`), cho ghi đè bằng biến `REALESRGAN_BIN`.

**Web**
- Route `/cong-cu/lam-net` trong AppLayout (có guard), thêm mục nav "Công cụ".
- Trang: vùng thả ảnh, Dropdown kiểu ảnh (Ảnh thật / Minh hoạ), dòng giá "Tốn N credit, còn M", nút làm nét (khoá khi thiếu credit, kèm link Bảng giá).
- Xong: so sánh trước/sau bằng thanh kéo, ghi kích thước cũ và mới. Nút "Tải về" (PNG). Nút "Lưu vào Tệp": chọn dự án bằng Dropdown, gọi `addAsset` với nhãn giữ mặc định `khac`.
- Trạng thái chờ có hiển thị (engine mất vài giây đến vài chục giây); lỗi hiện tại chỗ, nói rõ credit chưa bị trừ.

**Đề xuất của em (user chỉnh được)**
- Giá: 1 credit mỗi ảnh, cấu hình bằng biến `CREDIT_UPSCALE` (mặc định 1).
- Giới hạn: file tối đa 10 MB, cạnh dài tối đa 2000 px (ra tối đa 8000 px). Quá thì báo khách thu nhỏ trước.
- Quá thời gian engine: 120 s.
- Một ảnh mỗi lần; server chạy tối đa 1 tiến trình engine cùng lúc (GPU dev yếu), yêu cầu sau xếp chờ.

**Chốt sau vòng soát của người đọc độc lập (quyết định của em, user chỉnh được)**
- *Hai bản ảnh.* "Tải về" là PNG đầy đủ server trả. "Lưu vào Tệp" là bản trình duyệt tự nén bằng canvas: JPEG chất lượng 0,9, cạnh dài tối đa 3840 px. Lý do: `addAsset` chặn file trên 25 MB, server tạo video nhận mỗi ảnh tối đa 10 MB (`MAX_IMAGE_BYTES`), PNG 8000 px vượt cả hai. Làm trên canvas nên không thêm thư viện server (chưa có `sharp`). Nếu bản nén vẫn quá 10 MB thì hạ chất lượng thêm một bước trước khi lưu.
- *Chỉ chạy trên máy dev Windows lần này.* SkyReel chưa deploy, engine trong máy là bản `.exe`. Đường dẫn mặc định chọn theo hệ điều hành (`realesrgan-ncnn-vulkan.exe` trên Windows, không đuôi trên hệ khác). Không tìm thấy engine thì `quote` trả `enabled: false` và trang khoá nút, ghi "Công cụ đang tạm tắt". Chuyện chạy trên Linux/GPU production để lúc deploy.
- *Số dư không được âm.* Kiểm tra credit lần hai bên trong hàng đợi, ngay trước khi chạy engine. Vì server chỉ chạy một engine một lúc nên không còn hai yêu cầu cùng qua kiểm tra. Lệnh trừ dùng `updateMany` có điều kiện `credits >= cost`. Nếu điều kiện hụt (hiếm, ví dụ admin vừa trừ tay) thì không trả ảnh và báo hết credit.

## Để người làm tự quyết

- Bố cục chi tiết trang, thanh kéo so sánh tự làm hay dùng thư viện nhỏ (kiểm tra package.json trước).
- Cách xếp chờ 1 tiến trình (mutex trong service là đủ).
- Tên khoá i18n (theo kiểu `tool.upscale.*`).
- Test: service (thứ tự trừ credit, lỗi không trừ, file sai định dạng), controller, trang web (Vitest qua PowerShell).
