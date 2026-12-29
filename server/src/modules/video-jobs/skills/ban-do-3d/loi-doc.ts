import { docSo, soThanhChu } from '../so-thanh-chu';
import type { BanDo3dInput } from './prompt';

/**
 * Lời đọc skill "Bản đồ 3D chung cư" từ câu mẫu trong spec (bảng "Lời đọc").
 * Chỉ đọc số khách điền; dòng trống thì bỏ câu hoặc bỏ cả đoạn. Số đọc thành chữ.
 */
export interface RouteInfo { name: string; km: number; minutes: number }
export type SectionId = 'mo' | 'dat' | 'toa' | 'anh' | 'duong' | 'tien' | 'gia' | 'ket';
export interface LoiDoc {
  engine: 'vieneu';
  voice: string;
  tempo: number;
  sectionGap: number;
  music: number;
  say: Record<string, string>;
  sections: { id: SectionId; lines: string[] }[];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const round1 = (n: number) => Math.round(n * 10) / 10;
/** Phút đường đi làm tròn tới 5, tối thiểu 5 (lời và chữ trên hình dùng chung). */
export const phutKhoang = (m: number) => Math.max(5, Math.round(m / 5) * 5);
const minutes5 = phutKhoang;
/** Có câu và thẻ "Ví dụ một căn": khách cho diện tích và giá tính theo triệu/m². */
export const hasExample = (input: BanDo3dInput) => !!(input.sampleArea && input.price && /triệu\s*\/\s*m/i.test(input.price.unit));

function joinVa(xs: string[]): string {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}`;
}

export function buildLoiDoc(input: BanDo3dInput, city: string, routes: RouteInfo[], photoRoles: string[]): LoiDoc {
  const S: LoiDoc['sections'] = [];
  const add = (id: SectionId, lines: string[]) => lines.length && S.push({ id, lines });

  add('mo', [`Bay từ trên cao xuống ${city} nhé!`, ...(input.area ? [`Chỗ này là ${input.area}.`] : [])]);
  add('dat', [`Và ngay mảnh đất này, là dự án ${input.project}.`]);
  add('toa', [
    `${cap(soThanhChu(input.towers))} toà tháp, cao ${soThanhChu(input.floors)} tầng.`,
    ...(input.units ? [`Tổng cộng ${soThanhChu(input.units)} căn hộ.`] : []),
    'Trời tối xuống, cả toà lên đèn.',
  ]);
  if (photoRoles.includes('phoi-canh')) add('anh', ['Đây là phối cảnh thật của dự án.']);
  add(
    'duong',
    routes.map((r, i) =>
      i === 0
        ? `Từ đây đi ${r.name} khoảng ${soThanhChu(round1(r.km))} cây số, chừng ${soThanhChu(minutes5(r.minutes))} phút.`
        : `Ra ${r.name}, khoảng ${soThanhChu(minutes5(r.minutes))} phút.`,
    ),
  );
  if (input.amenities.length || photoRoles.includes('tien-ich'))
    add('tien', [
      'Nhấc toà nhà lên xem bên trong có gì nha.',
      ...(input.amenities.length ? [`Có ${joinVa(input.amenities.map(low))}.`] : []),
    ]);

  const gia: string[] = [];
  const p = input.price;
  if (p) {
    const unit = docSo(p.unit.replace(/\s*\/\s*m(?:²|2)/i, ' một mét vuông'));
    gia.push(`Giá mở bán từ ${soThanhChu(p.value)}${unit ? ' ' + unit : ''}${p.since ? `, áp dụng từ ${docSo(p.since)}` : ''}.`);
    // ví dụ một căn: chỉ khi khách cho diện tích và giá tính theo triệu/m²
    if (hasExample(input))
      gia.push(`Ví dụ một căn ${docSo(`${input.sampleArea} m²`)}, khoảng ${soThanhChu(round1((input.sampleArea! * p.value) / 1000))} tỷ.`);
  }
  if (input.handover) gia.push(`Bàn giao ${low(docSo(input.handover))}.`);
  add('gia', gia);

  const d = input.destinations;
  add('ket', [
    d.length >= 2
      ? `Nếu ở ${input.project}, bạn hay ra ${d[0]} hay ${d[1]} hơn? Bình luận cho mình biết nha!`
      : 'Căn tầng thấp hay tầng cao, bạn chọn căn nào? Bình luận cho mình biết nha!',
  ]);

  return { engine: 'vieneu', voice: 'Adam bựa', tempo: 1.02, sectionGap: 0.35, music: 0.42, say: {}, sections: S };
}
