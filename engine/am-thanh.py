"""Tạo giọng đọc + nhạc nền cho video, rồi ghi mốc thời gian vào spec.json.

Chạy: python am-thanh.py <thư mục mẫu>       (thư mục có loi-doc.json và spec.json)
Cần:  pip install vieneu "tokenizers<1" soundfile numpy; ffmpeg.

loi-doc.json:
  engine   "vieneu" (VieNeu-TTS v3 Turbo, Apache 2.0, chạy trên máy) hoặc "edge" (pip install edge-tts, giọng như ai-office)
  voice    vieneu: "Adam bựa", "Hải Đăng", "Ngọc Huyền"...; edge: "vi-VN-NamMinhNeural", "vi-VN-HoaiMyNeural"
  tail     số giây trống sau câu cuối (mặc định 1.6)
  tempo    tốc độ, 1.04 là nhanh hơn 4%, không đổi cao độ
Mỗi đoạn được đọc liền một hơi, không ghép từng câu, nên không bị ngắt quãng. Mốc từng câu dò theo chỗ nghỉ trong tiếng.
Có cài faster-whisper thì mỗi đoạn đọc thử `takes` lần, máy nghe lại và giữ bản rõ chữ nhất.

Thêm danh sách đoạn (python am-thanh.py <thư mục> mo,anh) thì chỉ đọc trước các đoạn đó và lưu lại.
Muốn thay bằng giọng khác (Vbee, tự thu âm): đặt file vào <thư mục mẫu>/giong/<id đoạn>.wav, đoạn nào có file thì dùng file đó.
Độ dài đổi thì hình tự khớp lại, vì spec ghi thời gian theo từng đoạn ("anh+1.5").
Ra: tieng.wav (giọng + nhạc), giong.wav (chỉ giọng), và cập nhật sections / end / audio trong spec.json.
"""
import hashlib, json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
import numpy as np
import soundfile as sf

SR = 48000
LEAD, TAIL = 0.25, 1.6  # giây trống trước câu đầu và sau câu cuối


def make_reader(cfg):
    """Trả về hàm đọc(chữ) -> mảng âm thanh SR."""
    if cfg.get("engine", "vieneu") == "edge":
        import asyncio, edge_tts
        rate = f"{round((cfg.get('tempo', 1) - 1) * 100):+d}%"

        def read(text):
            f = Path(tempfile.mkdtemp()) / "a.mp3"
            for k in range(12):  # dịch vụ hay trả về rỗng, phải thử lại
                try:
                    asyncio.run(edge_tts.Communicate(text, cfg["voice"], rate=rate, proxy=os.environ.get("HTTPS_PROXY")).save(str(f)))
                    return fx(load(f), "rubberband=pitch=1.06," + EQ)
                except Exception:
                    if k == 11: raise
                    time.sleep(min(6, 1 + k))
        return read
    from vieneu import Vieneu
    v = Vieneu()
    return lambda text: fx(np.asarray(v.infer(text, voice=cfg["voice"]), "float32"), f"atempo={cfg.get('tempo', 1)}," + EQ)


# tiếng sáng và chắc hơn, để nghe rõ trên loa điện thoại
EQ = "highpass=f=75,equalizer=f=3800:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=6:release=90:makeup=1.6"


def fx(y, chain):
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", chain, "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=y.astype("float32").tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, "float32").copy()


def make_judge():
    """Máy nghe lại bằng faster-whisper: đếm từ sai và lấy mốc giây từng từ. Không có thư viện thì trả về None."""
    try: from faster_whisper import WhisperModel
    except ImportError: return None
    m = WhisperModel(os.environ.get("WHISPER_MODEL", "deepdml/faster-whisper-large-v3-turbo-ct2"), device="cpu", compute_type="int8", cpu_threads=int(os.environ.get("OMP_NUM_THREADS", 4)))
    digit = {"1": "một", "2": "hai", "3": "ba"}
    norm = lambda w: digit.get(w := re.sub(r"[^\w]", "", w.lower()), w)

    def judge(y, text):
        z = np.interp(np.arange(0, len(y), SR / 16000), np.arange(len(y)), y).astype("float32")
        seg, _ = m.transcribe(z, language="vi", beam_size=2, word_timestamps=True, condition_on_previous_text=False)
        heard = [(norm(w.word), w.start, w.end) for s in seg for w in s.words if norm(w.word)]
        a, b = [norm(w) for w in text.split()], [h[0] for h in heard]
        D = np.zeros((len(a) + 1, len(b) + 1), int); D[:, 0] = range(len(a) + 1); D[0] = range(len(b) + 1)
        for i in range(1, len(a) + 1):
            for j in range(1, len(b) + 1): D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + (a[i - 1] != b[j - 1]))
        # lần ngược để biết từ thứ i của lời gốc rơi vào giây nào
        at, i, j = [None] * len(a), len(a), len(b)
        while i and j:
            if D[i, j] == D[i - 1, j - 1] + (a[i - 1] != b[j - 1]): i, j = i - 1, j - 1; at[i] = heard[j][1]
            elif D[i, j] == D[i - 1, j] + 1: i -= 1
            else: j -= 1
        known = [(k, v) for k, v in enumerate(at) if v is not None]
        at = np.interp(range(len(a)), [k for k, _ in known], [v for _, v in known]).round(2).tolist()
        return int(D[-1, -1]), " ".join(b), at
    return judge


def pauses(y, least=0.12):
    """[(bắt đầu, kết thúc)] các chỗ lặng, tính bằng giây."""
    h = SR // 100; n = len(y) // h
    quiet = np.sqrt((y[:n * h].reshape(n, h) ** 2).mean(1)) < 0.012
    out, a = [], None
    for i, q in enumerate(list(quiet) + [False]):
        if q and a is None: a = i
        if not q and a is not None:
            if (i - a) / 100 >= least: out.append((a / 100, i / 100))
            a = None
    return out


def split_lines(y, lines):
    """Mốc (từ, tới) của từng câu: chỗ nghỉ dài nhất ở gần vị trí tính theo số chữ."""
    total, n = len(y) / SR, sum(map(len, lines)); marks, seen = [], 0
    for l in lines[:-1]:
        seen += len(l); want = total * seen / n
        near = [p for p in pauses(y) if abs((p[0] + p[1]) / 2 - want) < 1.6 and (not marks or p[0] > marks[-1][1])]
        marks.append(max(near, key=lambda p: (p[1] - p[0]) - 0.25 * abs((p[0] + p[1]) / 2 - want)) if near else (want, want))
    return list(zip([0] + [m[1] for m in marks], [m[0] for m in marks] + [total]))


def trim(y, th=0.012):
    i = np.flatnonzero(np.abs(y) > th)
    return y[max(0, i[0] - SR // 50): i[-1] + SR // 12] if len(i) else y


def load(p):
    y, sr = sf.read(p, dtype="float32", always_2d=True)
    y = y.mean(1)
    return y if sr == SR else np.interp(np.arange(0, len(y), sr / SR), np.arange(len(y)), y).astype("float32")


def bed(n, seed=7):
    """Nhạc nền tự tổng hợp: hợp âm mềm + tiếng gảy ngũ cung, 112 nhịp/phút, có trống nhẹ."""
    out = np.zeros(n + SR * 4, "float32")
    beat = 60 / 112
    chords = [(48, 55, 64, 71), (45, 52, 60, 67), (41, 53, 60, 69), (43, 50, 59, 67)]
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    rng = np.random.default_rng(seed)
    bar, k = 4 * beat, 0
    while k * bar * SR < n:
        c, t0 = chords[k % 4], int(k * bar * SR)
        t = np.arange(int(bar * 1.25 * SR)) / SR
        env = np.minimum(t / 0.5, 1) * np.clip((bar * 1.25 - t) / (bar * 0.3), 0, 1)
        pad = sum(np.sin(2 * np.pi * hz(m) * t) + 0.25 * np.sin(4 * np.pi * hz(m) * t + 0.4) for m in c) * env * 0.05
        e = min(len(out), t0 + len(pad)); out[t0:e] += pad[:e - t0]
        for i in range(8):
            if rng.random() < 0.25: continue
            m = c[rng.integers(1, 4)] + 12
            u = np.arange(int(1.1 * SR)) / SR
            p = (np.sin(2 * np.pi * hz(m) * u) * np.exp(-u * 5) + 0.3 * np.sin(8 * np.pi * hz(m) * u) * np.exp(-u * 16)) * np.minimum(u / 0.004, 1) * 0.12
            a = t0 + int(i * beat / 2 * SR); e = min(len(out), a + len(p))
            if a < len(out): out[a:e] += p[:e - a]
        for i in range(4):  # trống trầm mỗi phách, lắc nhẹ giữa phách
            u = np.arange(int(0.22 * SR)) / SR
            kick = np.sin(2 * np.pi * (48 * u + 5 * (1 - np.exp(-u * 28)))) * np.exp(-u * 17) * 0.3
            hat = np.diff(rng.standard_normal(int(0.05 * SR) + 1)) * np.exp(-np.arange(int(0.05 * SR)) / SR * 90) * 0.022
            for w, at in ((kick, i), (hat, i + 0.5)):
                a = t0 + int(at * beat * SR); e = min(len(out), a + len(w))
                if a < len(out): out[a:e] += w[:e - a]
        k += 1
    out = out[:n]
    f = np.ones(n); f[:SR] = np.linspace(0, 1, SR); f[-2 * SR:] = np.linspace(1, 0, 2 * SR)
    return out * f


def with_preset(cfg):
    """loi-doc.json có "phongCach": lấy giọng đã lưu ở engine/phong-cach/<tên>.json; khóa ghi trong loi-doc thắng."""
    if not cfg.get("phongCach"):
        return cfg
    f = Path(__file__).parent / "phong-cach" / (cfg["phongCach"] + ".json")
    if not f.exists():
        sys.exit(f"Không có phong cách {cfg['phongCach']}")
    g = json.loads(f.read_text("utf8")).get("giong", {})
    return {**g, **cfg, "say": {**g.get("say", {}), **cfg.get("say", {})}}


def main():
    d = Path(sys.argv[1])
    cfg = with_preset(json.loads((d / "loi-doc.json").read_text("utf8")))
    spec = json.loads((d / "spec.json").read_text("utf8")) if (d / "spec.json").exists() else {}
    if len(sys.argv) > 2:  # chỉ đọc trước vài đoạn (để chạy song song), không ghi gì khác
        cfg["sections"] = [x for x in cfg["sections"] if x["id"] in sys.argv[2].split(",")]
    read = judge = None
    track, pos, sections = [], LEAD, []
    for sec in cfg["sections"]:
        text = " ".join(sec["lines"]); own = d / "giong" / f"{sec['id']}.wav"
        if own.exists():
            y = trim(load(own))
        elif (keep := d / ".giong-luu" / (hashlib.sha1(json.dumps([text, cfg.get("say"), cfg.get("engine"), cfg.get("voice"), cfg.get("tempo")]).encode()).hexdigest()[:12] + ".wav")).exists():
            y = load(keep)  # lời không đổi thì dùng lại bản đã đọc
        else:
            if read is None: read, judge = make_reader(cfg), make_judge()
            said = text
            for a, b in cfg.get("say", {}).items(): said = re.sub(rf"\b{re.escape(a)}\b", b, said)
            best = None
            for _ in range(cfg.get("takes", 4) if judge else 1):
                y = trim(read(said)); wrong, heard, at = 0, "", None
                if judge: wrong, heard, at = judge(y, text)
                hole = max([b - a for a, b in pauses(y)] or [0])
                score = wrong + 6 * max(0, hole - 0.55)  # trừ điểm bản có chỗ nghỉ quá dài
                if best is None or score < best[0]: best = (score, y, wrong, hole, heard, at)
                if score <= 1: break
            y = best[1]; keep.parent.mkdir(exist_ok=True); sf.write(keep, y, SR); keep.with_suffix(".json").write_text(json.dumps(best[5]))
            print(f"{sec['id']}: sai {best[2]}/{len(text.split())} từ, chỗ nghỉ dài nhất {best[3]:.2f}s | {best[4]}", flush=True)
        y = y / (np.sqrt(np.mean(y[np.abs(y) > 0.02] ** 2)) + 1e-9) * 0.12  # mọi đoạn to bằng nhau
        note = own.with_suffix(".json") if own.exists() else keep.with_suffix(".json")
        at = json.loads(note.read_text()) if note.exists() else None  # giây bắt đầu của từng từ
        lines, k = [], 0
        for (a, b), l in zip(split_lines(y, sec["lines"]), sec["lines"]):
            n = len(l.split())
            if at:
                a = at[k]; b = at[k + n] if k + n < len(at) else len(y) / SR
                b = min([p for p, q in pauses(y) if p > at[k + n - 1] and q <= b + 0.15] or [b])
            lines.append({"from": round(pos + a, 2), "to": round(pos + b, 2), "text": l, **({"at": [round(pos + x, 2) for x in at[k:k + n]]} if at else {})}); k += n
        track.append((pos, y)); sections.append({"id": sec["id"], "start": round(pos, 2), "end": lines[-1]["to"], "lines": lines})
        pos += len(y) / SR + cfg.get("sectionGap", 0.3)
    if len(sys.argv) > 2: return
    end = round(sections[-1]["end"] + cfg.get("tail", TAIL), 2)
    n = int(end * SR); voice = np.zeros(n, "float32")
    for t, y in track: a = int(t * SR); voice[a:a + len(y)] += y[:n - a]
    voice = np.tanh(voice * 1.5) / 1.5
    sf.write(d / "giong.wav", voice, SR)
    m = bed(n)
    # nhạc nhỏ đi khi có tiếng nói
    w = SR // 4; lvl = np.convolve(np.abs(voice[::100]), np.ones(w // 100 * 2) / (w // 100 * 2), "same")
    duck = 1 - 0.55 * np.clip(np.interp(np.arange(n), np.arange(len(lvl)) * 100, lvl) / 0.04, 0, 1)
    mix = voice + m * duck * cfg.get("music", 0.35)
    mix *= 0.89 / np.abs(mix).max()
    sf.write(d / "tieng.wav", mix, SR)
    spec.update(sections=sections, end=end, audio="tieng.wav")
    out = "{\n" + ",\n".join("  " + json.dumps(k) + ": " + ("[\n" + ",\n".join("    " + json.dumps(x, ensure_ascii=False) for x in v) + "\n  ]" if isinstance(v, list) else json.dumps(v, ensure_ascii=False)) for k, v in spec.items()) + "\n}\n"
    (d / "spec.json").write_text(out, "utf8")
    for x in sections: print(x["id"], x["start"], x["end"])
    print("end", end)


if __name__ == "__main__":
    main()
