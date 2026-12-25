"""Xuất bản web của video mẫu trong engine/samples cho trang /mau.

Mỗi mẫu được nén về 720x1280 (mp4 faststart) kèm một ảnh bìa jpg,
rồi ghi danh sách vào web/public/mau/mau.json.

engine/samples và web/public/mau đều nằm trong .gitignore: một số mẫu
dùng dữ liệu tờ rơi của người quen và thương hiệu thật, chỉ giữ ở máy.

Chạy:  python engine/xuat-mau-web.py          (bỏ qua file đã xuất)
       python engine/xuat-mau-web.py --lai    (xuất lại hết)
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

GOC = Path(__file__).resolve().parent
MAU = GOC / "samples"
RA = GOC.parent / "web" / "public" / "mau"

# nhom: bds | san-pham | giai-thich | ve-tinh
DANH_SACH = [
    {
        "id": "savila", "file": "savila/savila-v1.mp4", "nhom": "bds", "kieu": "ban-do-3d", "giong": "Adam bựa",
        "ten": {"vi": "Savila trên bản đồ 3D", "en": "Savila on a 3D map"},
        "mo": {"vi": "Bay từ ảnh vệ tinh xuống khu Sala, toà tháp dựng lên, lên đèn đêm, tiện ích và giá.",
               "en": "Flies from satellite view into Sala, towers rise, night lights, amenities and price."},
    },
    {
        "id": "ban-chai", "file": "ban-chai/ban-chai-v1.mp4", "nhom": "san-pham", "kieu": "san-pham", "giong": "Ngọc Huyền",
        "ten": {"vi": "Quảng cáo bàn chải điện", "en": "Electric toothbrush ad"},
        "mo": {"vi": "Phòng tắm dựng 3D, số liệu lớn chạy theo lời đọc giọng nữ.",
               "en": "3D bathroom, big numbers timed to a female voice-over."},
    },
    {
        "id": "skill-bds", "file": "skill-bds/skill-bds-v3.mp4", "nhom": "giai-thich", "kieu": "isometric", "giong": "Adam bựa",
        "ten": {"vi": "SkyReel làm video BĐS thế nào", "en": "How SkyReel makes property videos"},
        "mo": {"vi": "Video giải thích kiểu isometric, nhịp theo từng câu đọc.",
               "en": "Isometric explainer paced sentence by sentence."},
    },
    {
        "id": "vay-mua-nha", "file": "vay-mua-nha/vay-mua-nha-v1.mp4", "nhom": "giai-thich", "kieu": "isometric",
        "ten": {"vi": "Lãi vay mua nhà", "en": "Mortgage interest explained"},
        "mo": {"vi": "Giải thích lãi vay bằng hình isometric, không lời đọc.",
               "en": "Mortgage interest in isometric graphics, no voice-over."},
    },
]

VE_TINH = [
    ("ve-tinh/1-vu-tru/1-vu-tru.mp4", "Từ vũ trụ xuống", "From space down"),
    ("ve-tinh/2-tung-nam/2-tung-nam.mp4", "Thay đổi từng năm", "Year by year"),
    ("ve-tinh/3-ngay-dem/3-ngay-dem.mp4", "Ngày sang đêm", "Day to night"),
    ("ve-tinh/4-radar/4-radar.mp4", "Quét radar", "Radar scan"),
    ("ve-tinh-2/6-vong-phut/6-vong-phut.mp4", "Vòng 5, 10, 15 phút", "5, 10, 15 minute rings"),
    ("ve-tinh-2/7-theo-duong/7-theo-duong.mp4", "Đường ra sân bay", "Route to the airport"),
    ("ve-tinh-2/8-moc-len/8-moc-len.mp4", "Đất trống mọc thành phố", "Empty land grows a city"),
    ("ve-tinh-2/9-mua-nang/9-mua-nang.mp4", "Nắng, mưa, cầu vồng", "Sun, rain, rainbow"),
    # đã bỏ, không đưa lên trang mẫu: kiểu 5 (cắt khối đất), kiểu 10 (so sánh hai khu)
]
for f, vi, en in VE_TINH:
    DANH_SACH.append({
        "id": Path(f).stem, "file": f, "nhom": "ve-tinh", "kieu": "ve-tinh",
        "ten": {"vi": vi, "en": en},
        "mo": {"vi": "Hiệu ứng vệ tinh 6 giây, sông Hàn Đà Nẵng.", "en": "6-second satellite effect over Da Nang."},
    })


def do_dai(p: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                       capture_output=True, text=True, check=True)
    return round(float(r.stdout.strip()), 2)


def co_tieng(p: Path) -> bool:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", str(p)],
                       capture_output=True, text=True, check=True)
    return bool(r.stdout.strip())


def main() -> None:
    lai = "--lai" in sys.argv
    if not shutil.which("ffmpeg"):
        sys.exit("Cần ffmpeg và ffprobe trong PATH")
    RA.mkdir(parents=True, exist_ok=True)
    ket_qua = []
    for m in DANH_SACH:
        vao = MAU / m["file"]
        if not vao.exists():
            print("thiếu, bỏ qua:", m["file"])
            continue
        dai = do_dai(vao)
        tieng = co_tieng(vao)
        vid, bia = RA / f"{m['id']}.mp4", RA / f"{m['id']}.jpg"
        if lai or not vid.exists():
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(vao), "-vf", "scale=720:-2",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p",
                            *(["-c:a", "aac", "-b:a", "96k"] if tieng else ["-an"]),
                            "-movflags", "+faststart", str(vid)], check=True)
        if lai or not bia.exists():
            # khung ở 40% thời lượng: qua đoạn mở đầu, thấy được nội dung chính
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{dai * 0.4:.2f}", "-i", str(vao),
                            "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "4", str(bia)], check=True)
        ket_qua.append({
            "id": m["id"], "nhom": m["nhom"], "kieu": m["kieu"], "ten": m["ten"], "mo": m["mo"],
            "giong": m.get("giong"), "coTieng": tieng, "thoiLuong": dai,
            "video": f"/mau/{vid.name}", "bia": f"/mau/{bia.name}",
        })
        print(f"xong {m['id']:<14} {dai:>6.1f}s  {vid.stat().st_size / 1e6:5.1f} MB")
    (RA / "mau.json").write_text(json.dumps(ket_qua, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(ket_qua)} mẫu -> {RA / 'mau.json'}")


if __name__ == "__main__":
    main()
