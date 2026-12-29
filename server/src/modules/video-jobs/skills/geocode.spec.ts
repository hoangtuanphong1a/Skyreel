import { geocodeNear, reverseCity } from './geocode';

const fake = (body: unknown, ok = true) => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fn = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return { ok, status: ok ? 200 : 503, json: async () => body } as Response;
  }) as unknown as typeof fetch;
  return { fn, calls };
};

describe('geocodeNear', () => {
  it('passes a ±15 km viewbox, bounded, generic user agent', async () => {
    const f = fake([{ lon: '106.698', lat: '10.7726' }]);
    const r = await geocodeNear('Chợ Bến Thành', [106.7293, 10.7749], { fetcher: f.fn, gapMs: 0 });
    expect(r).toEqual([106.698, 10.7726]);
    const u = new URL(f.calls[0].url);
    expect(u.searchParams.get('q')).toBe('Chợ Bến Thành');
    expect(u.searchParams.get('bounded')).toBe('1');
    const [l, t, rr, b] = u.searchParams.get('viewbox')!.split(',').map(Number);
    expect((rr - l) * 111.32 * Math.cos((10.7749 * Math.PI) / 180)).toBeCloseTo(30, 0);
    expect((t - b) * 111.32).toBeCloseTo(30, 0);
    expect((f.calls[0].init!.headers as Record<string, string>)['User-Agent']).toBe('SkyReel/1.0');
    expect(f.calls[0].url).not.toMatch(/email/);
  });

  it('returns null on no result', async () => {
    expect(await geocodeNear('Không có chỗ này', [106.7, 10.7], { fetcher: fake([]).fn, gapMs: 0 })).toBeNull();
  });

  it('throws when the service fails', async () => {
    await expect(geocodeNear('A', [106.7, 10.7], { fetcher: fake({}, false).fn, gapMs: 0 })).rejects.toThrow();
  });
});

describe('reverseCity', () => {
  it('uses the city, Sài Gòn for Hồ Chí Minh', async () => {
    expect(await reverseCity([106.7, 10.77], { fetcher: fake({ address: { city: 'Thành phố Hồ Chí Minh' } }).fn, gapMs: 0 })).toBe('Sài Gòn');
    expect(await reverseCity([108.2, 16.05], { fetcher: fake({ address: { city: 'Thành phố Đà Nẵng' } }).fn, gapMs: 0 })).toBe('Đà Nẵng');
    expect(await reverseCity([105.9, 20.4], { fetcher: fake({ address: { state: 'Tỉnh Ninh Bình' } }).fn, gapMs: 0 })).toBe('Ninh Bình');
  });
  it('falls back when the service fails', async () => {
    expect(await reverseCity([106.7, 10.77], { fetcher: fake({}, false).fn, gapMs: 0 })).toBe('đây');
  });
});
