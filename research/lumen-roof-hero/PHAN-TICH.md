# Lumen Roof (lumen-roof-hero) — phân tích

Nguồn: https://motionsites.ai/design/lumen-roof-hero (miễn phí). Có prompt gốc: [PROMPT.md](PROMPT.md). Bản dựng lại: [index.html](index.html) (chỉ mới kiểm cú pháp bằng `node --check`, **chưa mở trên trình duyệt**). Khung hình video xem trước: [frames.jpg](frames.jpg).

## Kỹ thuật (không có clip AI)

- Hai ảnh tĩnh của **cùng một ngôi nhà**: ban ngày và ban đêm. Nhà được **tách nền** (ảnh cutout) đặt trên ảnh đất.
- Bấm Morning/Night:
  - 0–240 ms: nhà chìm xuống ~27% chiều cao màn hình, **sương (shader WebGL) dâng lên** che kín.
  - Lúc sương phủ kín (~240 ms): **đổi ảnh** ngày ↔ đêm.
  - 240–1060 ms: nhà nổi lên trong ánh sáng mới, sương tan; màu chữ/nền chuyển theo.
- Lớp: trời (mờ, đứng yên) / nhà dịch dọc / lớp nhoè tilt-shift / canvas sương / chữ.

## Cái đáng học cho video BĐS

- **Đổi ngày ↔ đêm mà không cần clip AI**: chỉ cần 2 ảnh cùng góc. Rẻ, nhanh, không lo "biến hình".
- **Che chỗ đổi ảnh bằng một lớp phủ** (sương, khói, mây, nhoè) — cùng nguyên tắc "đoạn phi lý thì che lại".
- Hợp khi khách chỉ có ảnh tĩnh và không muốn AI vẽ thêm: vẫn có chuyển cảnh đẹp.
