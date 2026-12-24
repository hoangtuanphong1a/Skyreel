---
name: giong-doc
description: Tạo giọng đọc tiếng Việt trẻ, năng động cho video SkyReel từ lời đọc trong loi-doc.json, tự kiểm chữ và khớp hình theo tiếng. Dùng khi cần lồng tiếng, đổi giọng hoặc sửa lời đọc của video.
---

# Giọng đọc cho video

> v0.1 (2026-12-23). Đã chạy thật cho `engine/samples/skill-bds` trên Linux. 2026-12-24 chạy được trên Windows (Python 3.13, `engine/samples/thu-giong`, 2 đoạn mất 96 giây kể cả tải model). Máy yếu có thể đặt `WHISPER_MODEL=Systran/faster-whisper-small`.

## Chạy

```bash
pip install vieneu "tokenizers<1" faster-whisper soundfile numpy   # cần thêm ffmpeg
python engine/am-thanh.py engine/samples/<tên>
node engine/render.mjs --spec engine/samples/<tên>/spec.json --out <file>.mp4
```

Lần đầu tải model từ Hugging Face. Nếu máy báo lỗi `xet`, đặt `HF_HUB_DISABLE_XET=1`.

## Chọn giọng (`engine` và `voice` trong loi-doc.json)

| engine | voice | Khi nào dùng |
|---|---|---|
| `vieneu` | `Adam bựa` (nam, Bắc) | Mặc định: trẻ, tự nhiên, rõ chữ |
| `vieneu` | `Hải Đăng` (nam, Bắc), `Ngọc Huyền`, `Trúc Ly` (nữ, Bắc) | Đổi chất giọng |
| `edge` | `vi-VN-NamMinhNeural` | Kiểu "Nam · Trẻ trung" của ai-office. Điều khoản thương mại chưa kiểm |

VieNeu-TTS v3 Turbo: Apache 2.0, chạy trên máy, không tính phí. Khi phát hành kèm model thì giữ LICENSE và NOTICE.

## Luật viết lời cho có năng lượng

1. Mở bằng câu hỏi hoặc câu chê đúng chỗ đau, không mở bằng lời chào.
2. Câu ngắn, mỗi câu một ý. Dùng từ nói: "khỏi lo sót", "có gì gửi nấy".
3. Dấu `!` và `?` đổi ngữ điệu thật, đặt ở câu cần nhấn, không đặt mọi câu.
4. Khoảng 3,7 từ mỗi giây. Video 90 giây cần khoảng 330 từ.

## Luật chống ngắt quãng

1. Đọc cả đoạn liền một hơi, không tạo từng câu rồi ghép.
2. Nghỉ giữa hai đoạn khoảng 0,3 giây (`sectionGap`). Máy quay bắt đầu đi sang cảnh mới khi câu cũ chưa hết.
3. Mỗi đoạn đọc tối đa 4 lần, máy nghe lại và giữ bản ít sai nhất. Nhìn dòng `sai x/y từ`: sai quá 2 từ thì sửa câu, thường do từ khó hoặc từ tiếng Anh.
4. Người phải nghe lại bản cuối. Máy chỉ kiểm được chữ, không kiểm được cảm xúc.
