import type { CookieOptions, Response } from 'express';

export const REFRESH_COOKIE_NAME = 'refresh_token';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export function getRefreshCookieMaxAgeMs(expiresIn = '7d'): number {
  if (expiresIn.endsWith('d')) {
    return Number(expiresIn.replace('d', '')) * 24 * 60 * 60 * 1000;
  }

  if (expiresIn.endsWith('h')) {
    return Number(expiresIn.replace('h', '')) * 60 * 60 * 1000;
  }

  if (expiresIn.endsWith('m')) {
    return Number(expiresIn.replace('m', '')) * 60 * 1000;
  }

  return 7 * 24 * 60 * 60 * 1000;
}

// COOKIE_SAMESITE=none khi web và API khác site (vd. web ở github.io, API ở
// onrender.com). Khi web và API cùng tên miền (hocdautumienphi.com +
// api.hocdautumienphi.com) để mặc định 'lax'. 'none' bắt buộc kèm Secure.
function baseCookieOptions(): CookieOptions {
  const raw = (process.env.COOKIE_SAMESITE || 'lax').toLowerCase();
  const sameSite = raw === 'none' || raw === 'strict' ? raw : 'lax';
  const secure = sameSite === 'none' || process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: REFRESH_COOKIE_PATH,
  };
}

function buildRefreshCookieOptions(maxAgeMs: number): CookieOptions {
  return { ...baseCookieOptions(), maxAge: maxAgeMs };
}

export function setRefreshTokenCookie(
  res: Response,
  refreshToken: string,
  maxAgeMs: number,
) {
  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    buildRefreshCookieOptions(maxAgeMs),
  );
}

export function clearRefreshTokenCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, baseCookieOptions());
}

export function getRefreshTokenFromRequest(
  cookies: Record<string, string | undefined>,
  bodyToken?: string,
): string | undefined {
  return cookies[REFRESH_COOKIE_NAME] || bodyToken || undefined;
}
