import { buildLoiDoc } from './loi-doc';
import type { BanDo3dInput } from './prompt';

const FULL: BanDo3dInput = {
  project: 'Savila',
  area: 'Khu đô thị Sala, Thủ Thiêm',
  center: [106.7293, 10.7749],
  towers: 2,
  floors: 12,
  units: 56,
  destinations: ['Chợ Bến Thành', 'Phố đi bộ Nguyễn Huệ'],
  amenities: ['Hồ bơi tràn bờ', 'Vườn trên không', 'Phòng gym'],
  price: { value: 184, unit: 'triệu/m²', since: '01/12/2026' },
  sampleArea: 72,
  handover: 'Quý 4/2027',
  roles: ['phoi-canh', 'tien-ich', 'mat-bang'],
};
const ROUTES = [
  { name: 'Chợ Bến Thành', km: 4.23, minutes: 7.9 },
  { name: 'Phố đi bộ Nguyễn Huệ', km: 3.9, minutes: 12.4 },
];
const MIN: BanDo3dInput = { project: 'X', center: [106.7, 10.7], towers: 1, floors: 10, destinations: [], amenities: [], roles: [] };

const ids = (l: ReturnType<typeof buildLoiDoc>) => l.sections.map((s) => s.id).join(',');
const sec = (l: ReturnType<typeof buildLoiDoc>, id: string) => l.sections.find((s) => s.id === id)!.lines.join(' ');

describe('buildLoiDoc', () => {
  it('uses the fixed voice settings', () => {
    expect(buildLoiDoc(MIN, 'Sài Gòn', [], [])).toMatchObject({ engine: 'vieneu', voice: 'Adam bựa', tempo: 1.02, sectionGap: 0.35, music: 0.42 });
  });

  it('full input has all 8 sections in order', () => {
    expect(ids(buildLoiDoc(FULL, 'Sài Gòn', ROUTES, ['phoi-canh', 'tien-ich', 'mat-bang']))).toBe('mo,dat,toa,anh,duong,tien,gia,ket');
  });

  it('no price, no handover, no photos, no destinations, no amenities leaves mo,dat,toa,ket', () => {
    expect(ids(buildLoiDoc(MIN, 'Sài Gòn', [], []))).toBe('mo,dat,toa,ket');
  });

  it('opening names the city and the area only when given', () => {
    const l = buildLoiDoc(FULL, 'Sài Gòn', ROUTES, []);
    expect(sec(l, 'mo')).toBe('Bay từ trên cao xuống Sài Gòn nhé! Chỗ này là Khu đô thị Sala, Thủ Thiêm.');
    expect(sec(buildLoiDoc(MIN, 'Đà Nẵng', [], []), 'mo')).toBe('Bay từ trên cao xuống Đà Nẵng nhé!');
    expect(sec(l, 'dat')).toBe('Và ngay mảnh đất này, là dự án Savila.');
  });

  it('45 floors is read as bốn mươi lăm', () => {
    expect(sec(buildLoiDoc({ ...MIN, floors: 45 }, 'Sài Gòn', [], []), 'toa')).toContain('bốn mươi lăm tầng');
    expect(sec(buildLoiDoc(FULL, 'Sài Gòn', [], []), 'toa')).toContain('Hai toà tháp, cao mười hai tầng. Tổng cộng năm mươi sáu căn hộ.');
  });

  it('example unit line only when sampleArea and price exist', () => {
    expect(sec(buildLoiDoc(FULL, 'Sài Gòn', [], []), 'gia')).toContain('khoảng mười ba phẩy hai tỷ');
    expect(sec(buildLoiDoc({ ...FULL, sampleArea: undefined }, 'Sài Gòn', [], []), 'gia')).not.toContain('Ví dụ');
  });

  it('price line reads the number, unit and date', () => {
    expect(sec(buildLoiDoc(FULL, 'Sài Gòn', [], []), 'gia')).toContain(
      'Giá mở bán từ một trăm tám mươi tư triệu một mét vuông, áp dụng từ ngày một tháng mười hai',
    );
  });

  it('ket uses two destinations when available', () => {
    expect(sec(buildLoiDoc(FULL, 'Sài Gòn', ROUTES, []), 'ket')).toBe(
      'Nếu ở Savila, bạn hay ra Chợ Bến Thành hay Phố đi bộ Nguyễn Huệ hơn? Bình luận cho mình biết nha!',
    );
    expect(sec(buildLoiDoc({ ...FULL, destinations: ['Chợ Bến Thành'] }, 'Sài Gòn', [], []), 'ket')).toContain('tầng thấp hay tầng cao');
  });

  it('route minutes are always said with khoảng, rounded to 5', () => {
    const l = buildLoiDoc(FULL, 'Sài Gòn', ROUTES, []).sections.find((s) => s.id === 'duong')!;
    expect(l.lines).toHaveLength(2);
    for (const line of l.lines) expect(line).toContain('khoảng');
    expect(l.lines[0]).toBe('Từ đây đi Chợ Bến Thành khoảng bốn phẩy hai cây số, chừng mười phút.');
    expect(l.lines[1]).toBe('Ra Phố đi bộ Nguyễn Huệ, khoảng mười phút.');
  });

  it('amenities are listed with và', () => {
    expect(sec(buildLoiDoc(FULL, 'Sài Gòn', [], []), 'tien')).toBe(
      'Nhấc toà nhà lên xem bên trong có gì nha. Có hồ bơi tràn bờ, vườn trên không và phòng gym.',
    );
  });
});
