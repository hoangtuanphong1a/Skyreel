/** Đọc số thành chữ tiếng Việt cho lời đọc (trên hình vẫn hiện số). */
const DIGIT = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

/** 0..999. `full` = nhóm đứng sau nhóm lớn hơn, nên đọc đủ "không trăm", "linh". */
function group(n: number, full: boolean): string {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
  const out: string[] = [];
  if (h || full) out.push(DIGIT[h], 'trăm');
  if (t > 1) {
    out.push(DIGIT[t], 'mươi');
    if (u) out.push(u === 1 ? 'mốt' : u === 4 ? 'tư' : u === 5 ? 'lăm' : DIGIT[u]);
  } else if (t === 1) {
    out.push('mười');
    if (u) out.push(u === 5 ? 'lăm' : DIGIT[u]);
  } else if (u) {
    if (h || full) out.push('linh');
    out.push(DIGIT[u]);
  }
  return out.join(' ');
}

function integer(n: number): string {
  if (n === 0) return DIGIT[0];
  const units = ['', 'nghìn', 'triệu', 'tỷ'];
  const groups: number[] = [];
  for (let x = n; x > 0; x = Math.floor(x / 1000)) groups.push(x % 1000);
  const out: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (!groups[i]) continue;
    out.push(group(groups[i], i < groups.length - 1));
    if (units[i]) out.push(units[i]);
  }
  return out.join(' ');
}

export function soThanhChu(n: number): string {
  const [i, f] = String(Math.abs(n)).split('.');
  const head = (n < 0 ? 'âm ' : '') + integer(Number(i));
  if (!f) return head;
  const lead = f.match(/^0*/)![0].length;
  const rest = f.slice(lead);
  return `${head} phẩy ${[...Array(lead)].map(() => DIGIT[0]).concat(rest ? [integer(Number(rest))] : []).join(' ')}`;
}

/** Đổi ngày, "Quý 4/2027", đơn vị m² và mọi số trong câu thành chữ. */
export function docSo(text: string): string {
  return text
    .replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (_, d, m, y) => `ngày ${+d} tháng ${+m} năm ${y}`)
    .replace(/\b(\d{1,2})\/(\d{4})\b/g, (_, q, y) => `${q} năm ${y}`)
    .replace(/\s*m(?:²|2)(?![\w])/g, ' mét vuông')
    .replace(/\d+(?:[.,]\d+)?/g, (x) => soThanhChu(Number(x.replace(',', '.'))));
}
