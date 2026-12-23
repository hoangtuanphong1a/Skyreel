// Đọc loại máy, hệ điều hành, trình duyệt từ User-Agent.
// Trình duyệt Chromium gửi thêm header X-Device (User-Agent Client Hints do web lấy):
// model máy Android, phiên bản Windows/macOS thật. Đây là thông tin tham khảo,
// người dùng có thể giả mạo, không dùng để xác thực.

export type DeviceType = 'phone' | 'tablet' | 'desktop' | 'unknown';
export type DeviceInfo = { label: string; type: DeviceType };

type Hints = { model?: string; platform?: string; platformVersion?: string; mobile?: boolean };

const clean = (v: unknown, max = 60) =>
  typeof v === 'string' ? v.replace(/[^\p{L}\p{N} ._()+\-/]/gu, '').trim().slice(0, max) : '';

function parseHints(raw?: string | string[]): Hints {
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (!s || s.length > 500) return {};
  try {
    const j = JSON.parse(s) as Record<string, unknown>;
    return {
      model: clean(j.model),
      platform: clean(j.platform, 30),
      platformVersion: clean(j.platformVersion, 20),
      mobile: j.mobile === true,
    };
  } catch {
    return {};
  }
}

const ver = (v?: string, parts = 2) => (v ? v.replace(/_/g, '.').split('.').slice(0, parts).join('.') : '');

function browserOf(ua: string): string {
  const m = (re: RegExp) => ua.match(re);
  let r: RegExpMatchArray | null;
  if (/Zalo/i.test(ua)) return 'Zalo';
  if (/FBAN|FBAV|FB_IAB/.test(ua)) return 'Facebook';
  if (/Instagram/.test(ua)) return 'Instagram';
  if ((r = m(/coc_coc_browser\/(\d+)/))) return 'Cốc Cốc ' + r[1];
  if ((r = m(/EdgA?\/(\d+)|EdgiOS\/(\d+)/))) return 'Edge ' + (r[1] || r[2]);
  if ((r = m(/OPR\/(\d+)|OPiOS\/(\d+)/))) return 'Opera ' + (r[1] || r[2]);
  if ((r = m(/SamsungBrowser\/(\d+)/))) return 'Samsung Internet ' + r[1];
  if ((r = m(/Firefox\/(\d+)|FxiOS\/(\d+)/))) return 'Firefox ' + (r[1] || r[2]);
  if ((r = m(/CriOS\/(\d+)|Chrome\/(\d+)/))) return 'Chrome ' + (r[1] || r[2]);
  if ((r = m(/Version\/(\d+(?:\.\d+)?).*Safari/))) return 'Safari ' + r[1];
  if (/Safari/.test(ua)) return 'Safari';
  return '';
}

export function describeDevice(uaRaw?: string, hintsRaw?: string | string[]): DeviceInfo | null {
  const ua = (uaRaw || '').slice(0, 512);
  if (!ua) return null;
  const h = parseHints(hintsRaw);
  const browser = browserOf(ua);
  let r: RegExpMatchArray | null;
  let type: DeviceType = 'unknown';
  const parts: string[] = [];

  if ((r = ua.match(/iPhone OS (\d+[_.]\d+)/)) || /iPhone/.test(ua)) {
    type = 'phone';
    parts.push('iPhone', r ? 'iOS ' + ver(r[1]) : 'iOS');
  } else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && h.mobile)) {
    type = 'tablet';
    r = ua.match(/OS (\d+[_.]\d+)/);
    parts.push('iPad', r ? 'iPadOS ' + ver(r[1]) : 'iPadOS');
  } else if ((r = ua.match(/Android (\d+(?:\.\d+)?)/))) {
    const mobile = /Mobile/.test(ua) || h.mobile === true;
    type = mobile ? 'phone' : 'tablet';
    parts.push((mobile ? 'Điện thoại Android ' : 'Máy tính bảng Android ') + r[1]);
    const fromUa = ua.match(/Android [\d.]+; (?:[a-z]{2}[-_][a-z]{2}; )?([^;)]+?)(?: Build\/|\))/i)?.[1]?.trim();
    const model = h.model || (fromUa && fromUa !== 'K' ? clean(fromUa) : '');
    if (model) parts.push(model);
  } else if (/Windows NT/.test(ua)) {
    type = 'desktop';
    const nt = ua.match(/Windows NT (\d+\.\d+)/)?.[1];
    let win = 'Windows';
    if (nt === '10.0') {
      const major = Number((h.platformVersion || '').split('.')[0]);
      win = h.platformVersion ? (major >= 13 ? 'Windows 11' : 'Windows 10') : 'Windows 10/11';
    } else if (nt === '6.3') win = 'Windows 8.1';
    else if (nt === '6.2') win = 'Windows 8';
    else if (nt === '6.1') win = 'Windows 7';
    parts.push('Máy tính ' + win);
  } else if (/Macintosh|Mac OS X/.test(ua)) {
    type = 'desktop';
    parts.push('Máy Mac', h.platformVersion ? 'macOS ' + ver(h.platformVersion) : 'macOS');
  } else if (/CrOS/.test(ua)) {
    type = 'desktop';
    parts.push('Chromebook');
  } else if (/Linux/.test(ua)) {
    type = 'desktop';
    parts.push('Máy tính Linux');
  } else if (/curl|PostmanRuntime|python-requests|node-fetch|axios|okhttp/i.test(ua)) {
    parts.push('Công cụ gọi API (' + clean(ua.split(/[ /]/)[0], 20) + ')');
  } else {
    parts.push('Thiết bị không rõ');
  }
  if (browser) parts.push(browser);
  return { label: parts.join(' · ').slice(0, 190), type };
}
