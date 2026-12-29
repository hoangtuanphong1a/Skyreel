// Hình học toà nhà trên ảnh trên cao (ảnh gốc 2048x1152). Số đo lấy từ ảnh: mỗi tầng một nấc, cánh trái và góc phải lệch nhau vì phối cảnh.
const KX = 860, KY = 270, KS = .3
/** Mép trên khi xây được h tầng (0 tới 40): [y cánh trái, y góc phải] theo hệ đo phóng to. */
const mep = (h) => h <= 5 ? [mix(1760, 1470, h / 5), mix(1900, 1570, h / 5)] : h <= 39 ? [mix(1470, 190, (h - 5) / 34), mix(1570, 215, (h - 5) / 34)] : [mix(190, 40, h - 39), mix(215, 40, h - 39)]
const X = (x) => KX + x * KS, Y = (y) => KY + y * KS
/** Đường bao dải tầng từ sàn a tới sàn b. rong: nới ra hai bên. */
function dai(c, a, b, rong = 0) {
  const [l0, r0] = mep(b), [l1, r1] = mep(a), xl = 66 - rong, xr = 757 + rong
  c.beginPath(); c.moveTo(X(xl), Y(l0)); c.lineTo(X(450), Y(l0)); c.lineTo(X(548), Y(r0)); c.lineTo(X(xr), Y(r0)); c.lineTo(X(xr), Y(r1)); c.lineTo(X(548), Y(r1)); c.lineTo(X(450), Y(l1)); c.lineTo(X(xl), Y(l1)); c.closePath()
}
