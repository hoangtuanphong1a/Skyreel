import { detectSkill } from '../../prompt-parser';
import { parseBanDo3d } from './prompt';

const SAVILA = `Kiểu video: Bản đồ 3D chung cư
Dự án: Savila
Khu vực: Khu đô thị Sala, Thủ Thiêm
Toạ độ: 10.7749, 106.7293
Số toà: 2
Số tầng: 12
Số căn: 56
Điểm đến: Chợ Bến Thành; Phố đi bộ Nguyễn Huệ
Tiện ích: Hồ bơi tràn bờ; Vườn trên không; Phòng gym
Giá: 184 triệu/m² (áp dụng từ 01/12/2026)
Bàn giao: Quý 4/2027
Ảnh 1: phối cảnh | Ảnh 2: tiện ích | Ảnh 3: mặt bằng`;

const MIN = `Kiểu video: Bản đồ 3D chung cư
Dự án: X
Toạ độ: 10.7, 106.7
Số tầng: 10`;

describe('parseBanDo3d', () => {
  it('parses the Savila sample prompt', () => {
    const { input, missing, errors } = parseBanDo3d(SAVILA);
    expect(missing).toEqual([]);
    expect(errors).toEqual([]);
    expect(input).toMatchObject({
      project: 'Savila',
      area: 'Khu đô thị Sala, Thủ Thiêm',
      center: [106.7293, 10.7749],
      towers: 2,
      floors: 12,
      units: 56,
      destinations: ['Chợ Bến Thành', 'Phố đi bộ Nguyễn Huệ'],
      price: { value: 184, unit: 'triệu/m²', since: '01/12/2026' },
      handover: 'Quý 4/2027',
      roles: ['phoi-canh', 'tien-ich', 'mat-bang'],
    });
    expect(input!.amenities).toHaveLength(3);
  });

  it('missing project, floors and coordinates are reported', () => {
    const r = parseBanDo3d('Kiểu video: Bản đồ 3D chung cư');
    expect(r.missing).toEqual(['Dự án', 'Số tầng', 'Toạ độ']);
    expect(r.input).toBeUndefined();
  });

  it('towers defaults to 1 and is limited to 1..4', () => {
    expect(parseBanDo3d(MIN).input!.towers).toBe(1);
    expect(parseBanDo3d(MIN + '\nSố toà: 6').errors).toContain('Số toà từ 1 đến 4');
  });

  it('more than 3 destinations is an error', () => {
    expect(parseBanDo3d(MIN + '\nĐiểm đến: A; B; C; D').errors).toContain('Tối đa 3 điểm đến');
  });

  it('reads decimal comma price and sample area, empty lists are empty', () => {
    const { input } = parseBanDo3d(MIN + '\nGiá: 72,5 triệu/m²\nDiện tích ví dụ: 72 m²');
    expect(input!.price).toEqual({ value: 72.5, unit: 'triệu/m²' });
    expect(input!.sampleArea).toBe(72);
    expect(input!.destinations).toEqual([]);
    expect(input!.amenities).toEqual([]);
  });
});

describe('detectSkill', () => {
  it('detects ban-do-3d without accents and lowercase', () => {
    expect(detectSkill('kiểu video: ban do 3d chung cu\nDự án: X')).toBe('ban-do-3d');
    expect(detectSkill('kieu video: ban do 3d chung cu')).toBe('ban-do-3d');
  });
  it('old apartment prompt stays can-ho', () => {
    expect(detectSkill('Kiểu video: Căn hộ chung cư\nDự án: A')).toBe('can-ho');
    expect(detectSkill('Dự án: A')).toBe('can-ho');
  });
});
