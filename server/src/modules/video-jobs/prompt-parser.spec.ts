/// <reference types="jest" />
import { buildSpec, parsePrompt, stillsFromManifest } from './prompt-parser';

const PENINSULA = `Kiểu video: Căn hộ
Dự án: Peninsula Đà Nẵng
Địa chỉ: Lô A2-1 Lê Văn Duyệt, Nại Hiên Đông, Sơn Trà, Đà Nẵng
Toạ độ: 16.090566, 108.227396
Ghi chú: Cách sông Hàn khoảng 200 m, gần cầu Thuận Phước
Căn: P1-12B.07 | Tầng 12B | 2 phòng ngủ | 72 m² | Hướng Đông Nam | View sông Hàn
Giá: 4,3 tỷ
Ảnh 1: phối cảnh
Ảnh 2: mặt bằng tầng
Ảnh 3: layout căn
Ảnh 4: phòng khách | Ảnh 5: bếp | Ảnh 6: phòng ngủ | Ảnh 7: phòng tắm`;

describe('parsePrompt', () => {
  it('đọc đủ trường của prompt mẫu căn hộ', () => {
    const p = parsePrompt(PENINSULA);
    expect(p.style).toBe('can-ho');
    expect(p.project).toBe('Peninsula Đà Nẵng');
    expect(p.center).toEqual([108.227396, 16.090566]);
    expect(p.unit).toEqual({ code: 'P1-12B.07', floor: '12B', bedrooms: '2 phòng ngủ', area: '72 m²', direction: 'Đông Nam', view: 'sông Hàn' });
    expect(p.price).toEqual({ value: '4,3', unit: 'tỷ' });
    expect(p.roles).toEqual([
      { kind: 'hero' }, { kind: 'floor' }, { kind: 'layout' },
      { kind: 'room', name: 'Phòng khách' }, { kind: 'room', name: 'Bếp' },
      { kind: 'room', name: 'Phòng ngủ' }, { kind: 'room', name: 'Phòng tắm' },
    ]);
    expect(p.missing).toEqual([]);
  });

  it('nhận nhãn không dấu, viết hoa, khoảng trắng thừa', () => {
    const p = parsePrompt('KIEU VIDEO :  can ho\ngia: 2.5 tỷ\nanh 1 : phoi canh');
    expect(p.style).toBe('can-ho');
    expect(p.price).toEqual({ value: '2.5', unit: 'tỷ' });
    expect(p.roles[0]).toEqual({ kind: 'hero' });
  });

  it('báo trường bắt buộc còn thiếu khi prompt không theo khuôn', () => {
    const p = parsePrompt('làm cho mình video căn hộ đẹp đẹp nhé');
    expect(p.missing).toEqual(expect.arrayContaining(['Dự án', 'Ảnh']));
  });

  it('giá không có đơn vị vẫn giữ nguyên chữ', () => {
    expect(parsePrompt('Giá: Liên hệ').price).toEqual({ value: 'Liên hệ', unit: '' });
  });
});

describe('buildSpec', () => {
  const files = ['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg', '6.jpg', '7.jpg'];

  it('ráp spec Peninsula từ prompt + ảnh', () => {
    const s = buildSpec(parsePrompt(PENINSULA), files);
    expect(s.title).toEqual(['Peninsula', 'Đà Nẵng']);
    expect(s.place).toMatchObject({ label: 'Nại Hiên Đông, Sơn Trà, Đà Nẵng', center: [108.227396, 16.090566], note: 'Cách sông Hàn khoảng 200 m, gần cầu Thuận Phước' });
    expect(s.hero).toEqual({ img: '1.jpg', chip: 'Căn P1-12B.07', lines: ['Tầng 12B', 'view sông Hàn'] });
    expect(s.plan).toMatchObject({ floor: '2.jpg', img: '3.jpg', headline: ['2 phòng ngủ', '72 m²'] });
    expect(s.rooms?.map((r) => [r.name, r.img])).toEqual([['Phòng khách', '4.jpg'], ['Bếp', '5.jpg'], ['Phòng ngủ', '6.jpg'], ['Phòng tắm', '7.jpg']]);
    expect(s.price).toEqual({ code: 'Mã căn P1-12B.07', value: '4,3', unit: 'tỷ' });
    expect(s.specs).toEqual([['Loại căn', '2 phòng ngủ'], ['Tầng', '12B'], ['Hướng', 'Đông Nam'], ['Tầm view', 'Sông Hàn'], ['Diện tích', '72 m²']]);
  });

  it('ảnh không được gán vai trò thì thành ảnh phòng theo thứ tự', () => {
    const s = buildSpec(parsePrompt('Dự án: Nhà A\nẢnh 1: phối cảnh'), ['a.jpg', 'b.jpg']);
    expect(s.hero?.img).toBe('a.jpg');
    expect(s.rooms).toEqual([{ name: 'Ảnh 2', img: 'b.jpg' }]);
  });

  it('không có ảnh phối cảnh thì lấy ảnh đầu làm phối cảnh', () => {
    const s = buildSpec(parsePrompt('Dự án: Nhà A'), ['a.jpg']);
    expect(s.hero?.img).toBe('a.jpg');
  });

  it('dự án không chứa tên thành phố thì dòng 2 là thành phố', () => {
    const s = buildSpec(parsePrompt('Dự án: Sun Cosmo\nĐịa chỉ: Ngũ Hành Sơn, Đà Nẵng'), ['a.jpg']);
    expect(s.title).toEqual(['Sun Cosmo', 'Đà Nẵng']);
  });
});

describe('dòng toạ độ trong prompt mẫu', () => {
  it('khách chưa điền số thì không có toạ độ, không bay vệ tinh', () => {
    const p = parsePrompt('Dự án: Nhà A\nToạ độ: vĩ độ, kinh độ (không bắt buộc; bấm chuột phải vào vị trí trên Google Maps để chép, có dòng này video mở đầu bằng cảnh bay từ vệ tinh)');
    expect(p.center).toBeUndefined();
    expect(p.note).toBeUndefined();
  });

  it('dán toạ độ chép từ Google Maps thì đổi sang [kinh độ, vĩ độ]', () => {
    expect(parsePrompt('Dự án: Nhà A\nToạ độ: 16.090566, 108.227396').center).toEqual([108.227396, 16.090566]);
  });
});

describe('stillsFromManifest', () => {
  const lv = (zs: number[]) => ({ levels: zs.map((z) => ({ z, img: `z${z}.jpg` })) });

  it('bỏ mức 11 đến 13 (Esri mép bậc thang), giữ mức xa nhất làm nền', () => {
    const s = stillsFromManifest(lv([10, 11, 12, 13, 14, 15, 16, 17, 18]))!;
    expect(s.levels.map((l) => l.z)).toEqual([10, 14, 15, 16, 17, 18]);
    expect(s.levels[0].img).toBe('sat/z10.jpg');
    expect(s).toMatchObject({ zStart: 10, zEnd: 17.3, dur: 6, landAt: 0.82 });
  });

  it('mức cao nhất thấp hơn 17.3 thì dừng ở mức đó', () => {
    expect(stillsFromManifest(lv([10, 14, 15, 16]))!.zEnd).toBe(16);
  });

  it('chỉ còn một mức thì không làm cảnh vệ tinh', () => {
    expect(stillsFromManifest(lv([10, 11, 12]))).toBeUndefined();
  });
});
