import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';

// Giữ request hiện tại trong suốt vòng xử lý, để AuditLogsService ghi được
// IP + thiết bị cho mọi hành động mà không phải truyền `req` qua từng service.
const storage = new AsyncLocalStorage<Request>();

export function requestContextMiddleware(req: Request, _res: Response, next: NextFunction) {
  storage.run(req, next);
}

export function currentRequest(): Request | undefined {
  return storage.getStore();
}
