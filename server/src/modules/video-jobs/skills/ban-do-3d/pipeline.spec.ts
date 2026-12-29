import { banDoJson, readDuongDi, satYearFrom, tileOf } from './pipeline';
import type { BanDo3dInput } from './prompt';

const input = (center: [number, number]): BanDo3dInput => ({ project: 'X', center, towers: 2, floors: 12, destinations: [], amenities: [], roles: [] });

describe('banDoJson', () => {
  it('computes the Sentinel tile', () => {
    expect(tileOf([106.7293, 10.7749])).toBe('48/P/XS');
    expect(tileOf([108.2208, 16.0544])).toBe('49/Q/BT');
    const o = banDoJson(input([106.7293, 10.7749]), {}, 2026).anh as { o: string | string[] };
    expect(([] as string[]).concat(o.o)[0]).toBe('48/P/XS');
  });

  it('vung is about 14 by 11 km around center', () => {
    const j = banDoJson(input([106.7293, 10.7749]), {}, 2026);
    const [w, s, e, n] = j.vung as number[];
    expect((e - w) * 111.32 * Math.cos((10.7749 * Math.PI) / 180)).toBeCloseTo(14, 0);
    expect((n - s) * 110.6).toBeCloseTo(11, 0);
    expect((w + e) / 2).toBeCloseTo(106.7293, 4);
    expect(j).toMatchObject({ lon: 106.7293, lat: 10.7749, anh: { nam: [2025, 2026], thang: [1, 2, 3, 12] } });
  });

  it('lot is the default site with margins, destinations go to diem and di', () => {
    const j = banDoJson(input([106.7293, 10.7749]), { d1: [106.698, 10.7726] }, 2026);
    expect(j.khuDat).toEqual({ at: [0, 0], angle: 27.3, len: 232, wid: 44 });
    expect(j.diem).toEqual({ d1: [106.698, 10.7726] });
    expect(j.di).toEqual({ tu: { site: [106.7293, 10.7749] }, den: { d1: [106.698, 10.7726] } });
    expect(banDoJson(input([106.7293, 10.7749]), {}, 2026).di).toBeUndefined();
  });
});

describe('readDuongDi', () => {
  it('parses window.DI', () => {
    const js = 'window.DI = {"site": {"d1": {"pt": [-3400.1, -290.2], "km": 4.23, "phut": 7.9, "route": [[0, 0], [1, 1]]}}};\n';
    expect(readDuongDi(js)).toEqual({ site: { d1: { pt: [-3400.1, -290.2], km: 4.23, phut: 7.9 } } });
  });
});

describe('satYearFrom', () => {
  it('takes the year of the last image line ban-do.py printed', () => {
    expect(satYearFrom('Overture x\nảnh S2A_48PXS_20250105_0_L2A mây 30.0%, thiếu 5%\nảnh S2B_48PXS_20240127_0_L2A mây 0.1%, thiếu 0%\nnhà 10', 2026)).toBe(2024);
    expect(satYearFrom('no image', 2026)).toBe(2026);
  });
});
