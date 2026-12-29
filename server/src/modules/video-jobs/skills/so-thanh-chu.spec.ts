import { docSo, soThanhChu } from './so-thanh-chu';

describe('soThanhChu', () => {
  it.each([
    [0, 'không'],
    [5, 'năm'],
    [10, 'mười'],
    [12, 'mười hai'],
    [15, 'mười lăm'],
    [21, 'hai mươi mốt'],
    [45, 'bốn mươi lăm'],
    [56, 'năm mươi sáu'],
    [105, 'một trăm linh năm'],
    [184, 'một trăm tám mươi tư'],
    [2026, 'hai nghìn không trăm hai mươi sáu'],
    [2.5, 'hai phẩy năm'],
    [13.2, 'mười ba phẩy hai'],
  ])('%p -> %s', (n, s) => expect(soThanhChu(n)).toBe(s));
});

describe('docSo', () => {
  it('reads dates, quarters and loose numbers', () => {
    expect(docSo('01/12/2026')).toBe('ngày một tháng mười hai năm hai nghìn không trăm hai mươi sáu');
    expect(docSo('Quý 4/2027')).toBe('Quý bốn năm hai nghìn không trăm hai mươi bảy');
    expect(docSo('72 m²')).toBe('bảy mươi hai mét vuông');
  });
});
