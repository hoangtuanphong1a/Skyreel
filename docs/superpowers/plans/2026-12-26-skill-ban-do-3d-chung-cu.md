# Skill Bản đồ 3D chung cư Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khách chọn skill "Bản đồ 3D chung cư" trên web, sửa prompt mẫu, kèm ảnh, duyệt ảnh tĩnh, nhận video dọc kiểu Savila có giọng đọc.

**Architecture:** Server (NestJS) đọc prompt bằng code, tìm tọa độ điểm đến, ghi `ban-do.json`, gọi các script Python có sẵn trong `engine/` để lấy dữ liệu bản đồ và đường đi. Sau đó server tự lập lời đọc và `spec.json` từ khuôn TypeScript, gọi `am-thanh.py` và `hieu-ung.py`, chụp ảnh tĩnh bằng `anh-tinh.mjs`, rồi dừng chờ khách duyệt. Khách duyệt thì server render 3 phần song song không tiếng, ghép lại rồi lồng tiếng một lần. Engine `ban-do-3d` được thêm tham số toà nhà và lớp ảnh chèn.

**Tech Stack:** NestJS 11, Prisma 7 (PGlite local), Jest; React 19, Vite, Vitest; three.js trong `engine/styles/ban-do-3d/compose.html`; Python 3.13 (VieNeu, pyarrow, rasterio, networkx); ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-26-skill-bds-tu-form-design.md`

**Phạm vi kế hoạch này:** skill Bản đồ 3D chung cư và hàng chọn skill trên web. Skill Hiệu ứng vệ tinh làm ở kế hoạch thứ hai, vì đường lấy dữ liệu của nó khác hẳn (điểm biển, ảnh nhiều năm, mỗi kiểu một khuôn máy quay).

## Global Constraints

- Không gọi Anthropic API. `ClaudeAgent` giữ tắt. Không đọc hay in giá trị trong `server/.env`.
- Không dùng ảnh Esri, Mapbox, Google cho skill mới. Không gọi `engine/satellite.mjs` cho style `ban-do-3d`.
- Dòng nguồn bắt buộc: `Contains modified Copernicus Sentinel data <năm ảnh> · © OpenStreetMap contributors, Overture Maps · Toà nhà: mô hình minh hoạ`. Có đoạn đường đi thì thêm `· Thời gian ước tính theo đường bộ, chưa tính kẹt xe`.
- Chỉ nói số khách điền. Dòng trống thì bỏ đoạn hoặc bỏ thẻ, không tự điền.
- Giọng: `engine: "vieneu"`, `voice: "Adam bựa"`, `tempo: 1.02`, `sectionGap: 0.35`, `music: 0.42`.
- Video 1080x1920, 30 fps.
- Không dùng `—` hay `–` trong chữ hiện cho khách. Không dùng `<select>` gốc. Không gạch dọc trước tiêu đề.
- Các file phải giữ CRLF thì sửa bằng Python đổi dòng: `web/src/i18n/dict.ts`, `HomePage*.tsx`, `schema.prisma`, `docs/NHAT-KY.md`, `global.css`, `TemplatesPage.tsx`.
- Vitest chạy qua PowerShell với `--maxWorkers=2`. Python in tiếng Việt cần `PYTHONIOENCODING=utf-8`.
- **Không commit từng bước.** Làm xong cả đợt, anh soi rồi mới commit (luật của anh). Các bước "Commit" của skill được thay bằng "kiểm xanh".
- Không deploy.

## Review Focus

1. **Tên dự án, khu, điểm đến có ký tự HTML** (`<`, `&`): `compose.html` dùng `innerHTML`, phải hiện đúng chữ, không vỡ trang. Test ở Task 1 và Task 4.
2. **Tên điểm đến trùng ở tỉnh khác** (ví dụ "Chợ Bến Thành" có ở nhiều nơi): tìm trong khung quanh dự án ±15 km. Không ra kết quả thì báo tên đó, không lấy kết quả xa. Test ở Task 5.
3. **Số tầng lớn** (ví dụ 45): hình thu cho vừa khung nhưng lời và chữ nói 45. Test ở Task 3 (lời), Task 4 (chữ), Task 1 (hình, soi ảnh tĩnh).
4. **Server khởi động lại khi job đang chờ duyệt:** job không bị đưa lại vào hàng đợi, vẫn chờ duyệt. Test ở Task 5.
5. **Bấm duyệt hai lần hoặc duyệt job không ở trạng thái chờ:** chỉ render một lần, lần sau báo lỗi rõ. Test ở Task 5.

---

### Task 0: Môi trường

**Files:** không sửa code.

- [ ] **Step 1:** `python -m pip install rasterio`. Kiểm: `python -c "import rasterio, pyarrow, shapely, networkx, vieneu, soundfile, scipy; print('ok')"` in `ok`.
- [ ] **Step 2:** Trong `server/`: `pnpm add mgrs` (tính mã ô Sentinel-2 từ tọa độ). Tra cách gọi qua Context7 hoặc README gói trước khi dùng.
- [ ] **Step 3:** Chạy thử đường dữ liệu trên một thư mục tạm có bản sao `engine/samples/savila/ban-do.json`, thêm khối `"di"` như `engine/samples/ve-tinh-hcm/ban-do.json`. Lệnh: `python engine/ban-do.py <tạm>` rồi `python engine/duong-di.py <tạm>`. Kết quả phải có `du-lieu.js`, `ve-tinh.jpg`, `duong-di.js` và in ra km, phút. Ghi lại thời gian chạy để Task 5 đặt khoảng tiến độ.

### Task 1: Engine `ban-do-3d`: toà nhà theo tham số và lớp ảnh chèn

**Files:**
- Modify: `engine/styles/ban-do-3d/compose.html` (khối "toà nhà của dự án", dòng 356 đến 445; thêm lớp `#photos`; sửa phần chú thích spec ở đầu file)
- Modify: `engine/render.mjs` (`resolveAssets`: đổi `s.photos[].img` thành `file://`)

**Interfaces:**
- Produces (khoá spec mới, Task 4 dùng):
  - `build.towers`: số toà, 1 đến 4, mặc định 2.
  - `build.floors`: số tầng vẽ, mặc định 7, tối đa 24 (Task 4 tự thu số tầng thật về số tầng vẽ).
  - `photos: [{img: string, from: number|string, to: number|string, caption?: string}]`: ảnh khách, hiện thành thẻ kính giữa màn hình, chuyển động phóng chậm (Ken Burns), mờ vào và mờ ra 0,4 giây.

- [ ] **Step 1:** Đổi các hằng `NT = 7` và `TX = [-L0 * .255, L0 * .255]` thành giá trị đọc từ `SPEC.build`. Chia đều các toà dọc chiều dài lô: `TL = L0 * 0.86 / towers`. Các hằng lệch tuyệt đối `GA`, `PI` và các số trong Sky Deck nhân theo `TL / 92` (92 m là `TL` của Savila). Không có `towers` và `floors` thì ra đúng như cũ.
- [ ] **Step 2:** Thêm `#photos` (lớp DOM nằm trên `#cards`). Thẻ có viền kính theo bảng màu đang dùng (`#57d6cb` hoặc vàng `#ffc861`), góc bo 18 px, rộng 900 px, ảnh `object-fit: cover`, chú thích dùng font BVP 600. Mọi chữ đưa vào `innerHTML` ở `heads`, `pins`, `cards`, `photos` phải escape `<`, `>`, `&`, `"`.
- [ ] **Step 3:** `resolveAssets` trong `render.mjs` đổi `s.photos[i].img`.
- [ ] **Step 4: Kiểm (bằng mắt):**
  - Chép `engine/samples/savila/` ra thư mục tạm, thêm `build.towers: 3`, `build.floors: 18`, một `photos` dùng `canh-phim/toa-nha-hoang-hon-v1.jpg` ở `toa+6` đến `toa+9`, và đổi một nhãn thành `A<b>&C`.
  - Chạy `node engine/anh-tinh.mjs --spec <tạm>/spec.json --out <tạm>/anh 3 len.1+2 toa+7 deck+2`.
  - Đạt khi: thấy 3 toà 18 tầng không đè nhau, thẻ ảnh hiện giữa màn, nhãn hiện đúng chữ `A<b>&C`.
  - Chạy lại với spec Savila gốc: ảnh `len.1+2` giống bản cũ.

### Task 2: Đọc prompt skill bản đồ 3D

**Files:**
- Create: `server/src/modules/video-jobs/skills/ban-do-3d/prompt.ts`
- Test: `server/src/modules/video-jobs/skills/ban-do-3d/prompt.spec.ts`
- Modify: `server/src/modules/video-jobs/prompt-parser.ts` (thêm `detectSkill`)

**Interfaces:**
- Consumes: `norm()` từ `prompt-parser.ts`.
- Produces:

```ts
export type SkillId = 'can-ho' | 'ban-do-3d';
export function detectSkill(text: string): SkillId; // "Kiểu video: Bản đồ 3D chung cư" -> 'ban-do-3d', còn lại 'can-ho'
export interface BanDo3dInput {
  project: string; area?: string; center: [number, number]; // [kinh, vĩ]
  towers: number; floors: number; units?: number;
  destinations: string[];          // tên, tối đa 3
  amenities: string[];
  price?: { value: number; unit: string; since?: string }; // 184, "triệu/m²", "01/12/2026"
  sampleArea?: number;             // m², từ "Diện tích ví dụ"
  handover?: string;
  roles: ('phoi-canh' | 'tien-ich' | 'mat-bang' | undefined)[]; // theo thứ tự ảnh
}
export function parseBanDo3d(text: string): { input?: BanDo3dInput; missing: string[]; errors: string[] };
```

- [ ] **Step 1: Viết test.**
  - `parses the Savila sample prompt`: prompt mẫu trong spec cho ra `project 'Savila'`, `area 'Khu đô thị Sala, Thủ Thiêm'`, `center [106.7293, 10.7749]`, `towers 2`, `floors 12`, `units 56`, `destinations ['Chợ Bến Thành','Phố đi bộ Nguyễn Huệ']`, `amenities.length 3`, `price {value:184, unit:'triệu/m²', since:'01/12/2026'}`, `handover 'Quý 4/2027'`, `roles ['phoi-canh','tien-ich','mat-bang']`.
  - `missing project, floors and coordinates are reported`: prompt chỉ có `Kiểu video: Bản đồ 3D chung cư` thì `missing` bằng `['Dự án','Số tầng','Toạ độ']`.
  - `towers defaults to 1 and is limited to 1..4`: không có dòng thì `towers 1`. `Số toà: 6` thì có lỗi `"Số toà từ 1 đến 4"`.
  - `more than 3 destinations is an error`: 4 tên thì có lỗi `"Tối đa 3 điểm đến"`.
  - `detectSkill` cho `'ban-do-3d'` với `kiểu video: ban do 3d chung cu` (không dấu, chữ thường), cho `'can-ho'` với prompt căn hộ cũ.
- [ ] **Step 2:** `pnpm test -- prompt.spec` trong `server/`. Phải FAIL vì chưa có module.
- [ ] **Step 3:** Viết `parseBanDo3d` và `detectSkill`. Danh sách ngăn bằng `;` hoặc `,`. Giá: số đầu (dấu phẩy thập phân) + đơn vị + `(áp dụng từ X)` không bắt buộc. Tọa độ theo thứ tự `vĩ, kinh` như parser căn hộ.
- [ ] **Step 4:** Chạy lại. Phải PASS, kèm test parser căn hộ cũ.

### Task 3: Lời đọc từ câu mẫu

**Files:**
- Create: `server/src/modules/video-jobs/skills/ban-do-3d/loi-doc.ts`, `server/src/modules/video-jobs/skills/so-thanh-chu.ts`
- Test: `.../ban-do-3d/loi-doc.spec.ts`, `.../skills/so-thanh-chu.spec.ts`

**Interfaces:**
- Consumes: `BanDo3dInput` (Task 2).
- Produces:

```ts
export function soThanhChu(n: number): string; // đọc số tiếng Việt
export interface RouteInfo { name: string; km: number; minutes: number }
export type SectionId = 'mo' | 'dat' | 'toa' | 'anh' | 'duong' | 'tien' | 'gia' | 'ket';
export interface LoiDoc { engine: 'vieneu'; voice: string; tempo: number; sectionGap: number; music: number; say: Record<string, string>; sections: { id: SectionId; lines: string[] }[] }
export function buildLoiDoc(input: BanDo3dInput, city: string, routes: RouteInfo[], photoRoles: string[]): LoiDoc;
```

Câu mẫu lấy đúng bảng "Lời đọc" trong spec.

- [ ] **Step 1: Viết test.**
  - `soThanhChu`: `12` → `mười hai`; `21` → `hai mươi mốt`; `45` → `bốn mươi lăm`; `184` → `một trăm tám mươi tư`; `105` → `một trăm linh năm`; `2.5` → `hai phẩy năm`.
  - `full input has all 8 sections in order`: thứ tự id là `mo,dat,toa,anh,duong,tien,gia,ket`.
  - `no price, no handover, no photos, no destinations, no amenities leaves mo,dat,toa,ket`.
  - `45 floors is read as bốn mươi lăm`: dòng `toa` chứa `bốn mươi lăm tầng`.
  - `example unit line only when sampleArea and price exist`: có `sampleArea 72` và giá 184 thì `gia` chứa `khoảng mười ba phẩy hai tỷ`; thiếu `sampleArea` thì không có câu "Ví dụ".
  - `ket uses two destinations when available`: hai điểm thì câu kết có cả hai tên; một điểm thì dùng câu "tầng thấp hay tầng cao".
  - `route minutes are always said with khoảng`: mọi dòng `duong` chứa `khoảng`.
- [ ] **Step 2:** Chạy, phải FAIL.
- [ ] **Step 3:** Viết code. Tổng tiền ví dụ = `sampleArea * price / 1000` tỷ, làm tròn 1 chữ số. Km đọc làm tròn 1 chữ số, phút làm tròn tới 5 (tối thiểu 5).
- [ ] **Step 4:** Chạy, phải PASS.

### Task 4: Dựng `spec.json` từ khuôn

**Files:**
- Create: `server/src/modules/video-jobs/skills/ban-do-3d/khuon.ts`
- Test: `.../ban-do-3d/khuon.spec.ts`

**Interfaces:**
- Consumes: `BanDo3dInput`, `LoiDoc` (Task 3), `RouteInfo`.
- Produces:

```ts
export interface GeoInfo { city: string; satYear: number; routes: (RouteInfo & { key: string; pt: [number, number] })[] }
export function buildSpec(input: BanDo3dInput, loi: LoiDoc, geo: GeoInfo, photos: { role: string; file: string }[]): Record<string, unknown>;
```

`key` là tên điểm trong `du-lieu.js`, ví dụ `d1`. `pt` là mét quanh gốc, gốc tại điểm khách chấm.

- [ ] **Step 1: Viết test.**
  - `every time reference points to an existing section`: duyệt mọi chuỗi mốc dạng `id(.n)?(±s)?` trong spec, id phải nằm trong `loi.sections`. Chạy với input đủ và input tối thiểu.
  - `site is at origin and len/wid grow with towers`: `site.at` bằng `[0,0]`; `towers 1` cho `len` nhỏ hơn `towers 3`.
  - `floors above 24 are drawn as 24 but heads say the real number`: `floors 45` thì `build.floors` bằng 24, và có một dòng `heads` chứa `45 tầng`.
  - `price cards only when price, example card only with sampleArea`: không giá thì không có `price`; có giá mà không có `sampleArea` thì 1 thẻ.
  - `source line has the required credits`: `source` chứa `Copernicus Sentinel data 2026`, `Overture Maps`, `mô hình minh hoạ`; có `routes` thì chứa thêm `chưa tính kẹt xe`.
  - `photos map to their sections`: ảnh `phoi-canh` có `from` bắt đầu bằng `anh`, `tien-ich` bằng `tien`, `mat-bang` bằng `gia`.
  - `long names are shortened`: tên dự án 60 ký tự thì chữ `to` trong `heads` dài tối đa 22 ký tự, có dấu `…`.
  - `html characters pass through as plain text`: tên `A<b>&C` nằm nguyên trong spec (engine escape ở Task 1).
- [ ] **Step 2:** Chạy, phải FAIL.
- [ ] **Step 3:** Viết `buildSpec`.
  - Máy quay mỗi đoạn là một mảnh khuôn riêng, đổi từ khung máy quay Savila (`engine/samples/savila/spec.json` → `cam`) bằng cách trừ `site.at` của Savila `[17,-29]`. Đoạn nào có thì ghép mảnh đó vào.
  - Đoạn `duong`: mỗi điểm đến một cảnh. `at` là trung điểm giữa lô và điểm đến, `head` là hướng tới điểm đến, `dist = clamp(1.7 × khoảng cách, 1800, 9000)`, vẽ `routes` với `pts: key`.
  - `sky`, `build.lift`, `build.glow`, `sfx` theo Savila, mốc chuyển sang id mới.
  - `chip` là `SkyReel · Bản đồ 3D`.
- [ ] **Step 4:** Chạy, phải PASS.

### Task 5: Hàng đợi job: chuẩn bị, chờ duyệt, render

**Files:**
- Modify: `server/prisma/schema.prisma` (enum `VideoJobStatus` thêm `REVIEW`; CRLF), tạo migration bằng `pnpm prisma migrate dev --name job-review`
- Create: `server/src/modules/video-jobs/skills/ban-do-3d/pipeline.ts`
- Create: `server/src/modules/video-jobs/skills/geocode.ts`
- Modify: `server/src/modules/video-jobs/video-jobs.service.ts`, `video-jobs.controller.ts`
- Test: `.../ban-do-3d/pipeline.spec.ts`, `.../skills/geocode.spec.ts`, `server/src/modules/video-jobs/video-jobs.service.spec.ts` (tạo nếu chưa có)

**Interfaces:**
- Consumes: Tasks 2, 3, 4.
- Produces:

```ts
// geocode.ts: Nominatim, User-Agent "SkyReel/1.0" (không gửi email), tối đa 1 lời gọi/giây, viewbox ±15 km quanh center, bounded=1
export function geocodeNear(name: string, center: [number, number]): Promise<[number, number] | null>;
export function reverseCity(center: [number, number]): Promise<string>; // tên thành phố hoặc tỉnh
// pipeline.ts
export function banDoJson(input: BanDo3dInput, dest: Record<string, [number, number]>, year: number): Record<string, unknown>; // lon, lat, vung (~14x11 km), anh.o ("48/P/XS"), anh.nam [year-1, year], thang [1,2,3,12], khuDat, diem, di
export function readDuongDi(jsText: string): Record<string, Record<string, { km: number; phut: number; pt: [number, number] }>>; // đọc "window.DI = {...}"
// service
approve(userId: number, id: string): Promise<JobView>;  // chỉ khi status REVIEW
// controller
// POST /video-jobs/:id/approve ; GET /video-jobs/:id/still/:name ; GET /video-jobs/:id/voice
// JobView thêm stills: string[] (tên file ảnh tĩnh), hasVoice: boolean
```

- [ ] **Step 1: Viết test.**
  - `banDoJson computes the Sentinel tile`: `center [106.7293,10.7749]` cho `anh.o` bằng `48/P/XS`. Thêm một ca Đà Nẵng với mã ô Task 0 xác nhận là phủ đủ (skill ghi `48/P/ZC` cho sông Hàn).
  - `banDoJson vung is about 14 by 11 km around center`.
  - `readDuongDi parses window.DI`.
  - `geocodeNear passes a ±15 km viewbox and returns null on no result` (mock `fetch`).
  - `create rejects unknown destination names`: điểm đến không tìm được thì `BadRequestException` có tên điểm đó.
  - `create accepts ban-do-3d without images` (căn hộ vẫn bắt ít nhất 1 ảnh).
  - `approve only from REVIEW`: job `DONE` hoặc `RUNNING` thì `BadRequestException`; `REVIEW` thì chuyển `QUEUED` với bước render; gọi hai lần thì lần hai lỗi.
  - `restart keeps REVIEW jobs out of the queue`: `onModuleInit` không enqueue job `REVIEW`.
- [ ] **Step 2:** Chạy, phải FAIL.
- [ ] **Step 3:** Viết code.
  - `create()` gọi `detectSkill`, đặt `style`. Với `ban-do-3d`: `parseBanDo3d` lỗi thì báo ngay; geocode điểm đến ngay lúc tạo; lưu tọa độ điểm đến vào `spec` tạm (khoá `input`).
  - `run()` rẽ theo `job.style`. Style `ban-do-3d` chạy theo thứ tự:
    1. ghi `ban-do.json`;
    2. `ban-do.py` (tiến độ 5 → 35);
    3. `duong-di.py` (35 → 45);
    4. `buildLoiDoc` + `buildSpec`, ghi `loi-doc.json` và `spec.json`;
    5. `am-thanh.py` (45 → 75);
    6. `hieu-ung.py` (75 → 80);
    7. `anh-tinh.mjs` mỗi đoạn một mốc giữa đoạn, ra `stills/` (80 → 95);
    8. `status REVIEW`, `step 'Chờ duyệt ảnh tĩnh'`.
  - Python gọi bằng biến cấu hình `PYTHON` (mặc định `python`), env thêm `PYTHONIOENCODING=utf-8`.
  - Cache dữ liệu bản đồ: `storage/ban-do-cache/<lat 4 số>_<lon 4 số>/`, có `du-lieu.js` thì chép sang, bỏ qua `ban-do.py`.
  - Kiểm mây: ảnh tĩnh mốc `dat` có độ sáng trung bình vùng giữa khung quá 0,85 (trắng mây) thì chạy lại `ban-do.py` với `anh.nam` lùi một năm, tối đa 1 lần.
  - Bước render sau khi duyệt: 3 tiến trình `render.mjs --mute 1 --from --to`, ghép bằng `ffmpeg -f concat`, lồng `tieng.wav` một lần, ra `output.mp4`, rồi kiểm độ dài bằng `ffprobe` lệch dưới 0,2 giây so với `spec.end`.
  - `onModuleInit` chỉ đưa `QUEUED`/`RUNNING` lại hàng đợi.
  - `updateSpec` và `agentEdit` báo lỗi với style khác `can-ho`.
- [ ] **Step 4:** Chạy toàn bộ test server, phải PASS. Kiểm `pnpm exec tsc --noEmit`.

### Task 6: Web: hàng chọn skill, prompt mẫu, trang duyệt

**Files:**
- Create: `web/src/data/skills.ts` (danh sách skill BĐS + prompt mẫu)
- Modify: `web/src/pages/HomePage.tsx` (CRLF), `web/src/pages/VideoJobPage.tsx`, `web/src/api/videoJobs.ts`, `web/src/i18n/dict.ts` (CRLF)
- Test: `web/src/pages/HomePage.test.tsx`, `web/src/pages/VideoJobPage.test.tsx` (tạo nếu chưa có)

**Interfaces:**
- Consumes: endpoint của Task 5.
- Produces:

```ts
export interface BdsSkill { id: 'can-ho' | 'ban-do-3d'; name: { vi: string; en: string }; desc: { vi: string; en: string }; prompt: { vi: string; en: string }; needsImage: boolean }
export const BDS_SKILLS: BdsSkill[];
// api/videoJobs.ts
export function approveJob(id: string): Promise<VideoJob>;
export function stillUrl(id: string, name: string): string;
export function voiceUrl(id: string): string;
```

- [ ] **Step 1: Viết test.**
  - `choosing Bản đồ 3D fills the template prompt`: bấm chip "Bản đồ 3D chung cư" thì ô prompt chứa `Kiểu video: Bản đồ 3D chung cư`.
  - `ban-do-3d can start without images` (nút tạo bật khi có prompt); căn hộ vẫn cần ảnh.
  - `review job shows stills, voice player and approve button`: job `REVIEW` với 3 ảnh thì có 3 `img`, có `audio`, bấm "Duyệt, render video" thì gọi `approveJob`.
  - `Sửa prompt goes back to composer with the old prompt`: điều hướng tới `/?tu=<id>`, ô soạn chứa prompt cũ.
  - `editor and agent panel are hidden for ban-do-3d jobs`.
- [ ] **Step 2:** Chạy, phải FAIL.
- [ ] **Step 3:** Viết code.
  - Chip skill nằm dưới hàng danh mục khi danh mục là BĐS, dạng nút bo tròn như chip đang có, không dùng `<select>`.
  - Đổi skill khi ô đã có chữ khác prompt mẫu thì hỏi bằng hộp xác nhận tự làm trước khi ghi đè.
  - Trang duyệt: lưới ảnh tĩnh 9:16, bấm mở xem lớn, `audio` nghe lời đọc, hai nút "Duyệt, render video" và "Sửa prompt".
  - Ảnh cũ khi "Sửa prompt": tải lại từ `/video-jobs/:id/input/:name` thành `File`.
  - Chữ tiếng Việt và tiếng Anh đặt trong `dict.ts`.
- [ ] **Step 4:** `pnpm exec tsc -b` và Vitest các file trên, phải PASS. oxlint sạch trên file đã sửa.

### Task 7: Chạy thật và giao

- [ ] **Step 1:** Bật DB, API, web (`pnpm db:local`, `pnpm start:dev`, web dev 5180). Trong tab Playwright riêng, đăng nhập `khachhang`. Chạy 3 prompt:
  1. prompt Savila trong spec;
  2. một chung cư ở Đà Nẵng có 3 điểm đến và 3 ảnh;
  3. prompt chỉ có dự án, tọa độ và số tầng.
- [ ] **Step 2:** Với mỗi job, xem ảnh tĩnh ở trang duyệt. Soi: chữ đè, tràn mép, toà nhà trông đồ chơi, mây che, dòng nguồn. Sửa khuôn ở Task 4 hoặc engine ở Task 1 nếu lỗi.
- [ ] **Step 3:** Duyệt và render job 1 và job 3. Kiểm `ffprobe` độ dài, xem lướt video, nghe lời. Job 3 không có đoạn `anh`, `duong`, `tien`, `gia`.
- [ ] **Step 4:** Thêm mục đầu `docs/NHAT-KY.md` (CRLF). Cập nhật `skills/ban-do-3d/SKILL.md` một mục "Làm từ web". Tắt server. Báo anh kết quả, kèm đường dẫn video, chờ anh soi rồi mới commit.
