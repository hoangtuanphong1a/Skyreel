# Giấy phép engine làm nét / phục chế ảnh

Ghi chú ngày 2026-12-23. SkyReel định bán lẻ tính năng phục chế, làm nét ảnh, nên mọi engine đưa vào sản phẩm phải cho phép dùng thương mại.

> Không phải tư vấn pháp lý. Giấy phép có thể đổi: trước khi phát hành, đọc lại file LICENSE trên repo gốc của từng engine.

## Không dùng

| Thành phần | Lý do |
|---|---|
| Waifu2x-Extension-GUI (AaronFeng753) | File `LICENSE_许可协议.txt`: "free for PERSONAL USE ONLY", dùng thương mại phải mua bản Premium. Không lấy code, giao diện hay bộ cài của nó. Bản trên máy (`D:\Tools\Waifu2x-Extension-GUI`) chỉ để dùng cá nhân/tham khảo. |
| CodeFormer (phục chế khuôn mặt) | S-Lab License 1.0: cấm dùng thương mại. |

## Dùng được cho thương mại

| Engine | Giấy phép | Điều kiện |
|---|---|---|
| Real-ESRGAN (`realesrgan-ncnn-vulkan`), repo gốc xinntao/Real-ESRGAN | BSD 3-Clause | Kèm file LICENSE + dòng copyright trong bộ cài. Không dùng tên tác giả để quảng cáo. |
| waifu2x-ncnn-vulkan (nihui) | MIT | Kèm LICENSE. |
| realcugan-ncnn-vulkan (nihui) | MIT | Kèm LICENSE. |

Tải engine từ repo gốc, **không** lấy bản đổi tên `*_waifu2xEX.exe` trong Waifu2x-Extension-GUI (đã bị sửa, không rõ nguồn).

## Vùng xám, kiểm tra kỹ trước khi dùng

- **GFPGAN** (phục chế mặt): code Apache-2.0, nhưng model train trên FFHQ (giấy phép dữ liệu non-commercial). Model weights dùng thương mại chưa chắc an toàn.

## Hướng đã chốt

- Lõi làm nét: Real-ESRGAN, gọi qua dòng lệnh, giao diện SkyReel tự làm.
  ```
  realesrgan-ncnn-vulkan.exe -i input.jpg -o output.png -n realesrgan-x4plus -s 4
  ```
  Model: `realesrgan-x4plus` cho ảnh thật, `realesrgan-x4plus-anime` cho anime/minh hoạ.
- Bộ cài/app phải có thư mục `licenses/` chứa LICENSE của mọi engine đi kèm.
- Muốn thêm engine mới: kiểm tra giấy phép code **và** giấy phép model weights, ghi vào file này trước khi tích hợp.
