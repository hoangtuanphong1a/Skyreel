/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

interface ResponseData<T> {
  status: string;
  message: string;
  data?: T | null;
  meta?: Record<string, unknown>;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ResponseData<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ResponseData<T>> {
    return next.handle().pipe(
      map((response: unknown): ResponseData<T> => {
        const res = context.switchToHttp().getResponse<any>();
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        const statusCode = res?.statusCode;

        if (
          response &&
          typeof response === 'object' &&
          ('status' in response || 'data' in response || 'message' in response)
        ) {
          const payload = response as ResponseData<T>;
          return {
            status: 'success',
            message: payload.message || 'Success',
            data: payload.data ?? undefined,
            meta: payload.meta,
          };
        }

        return {
          status: 'success',
          message: statusCode === 201 ? 'Created successfully' : 'Success',
          data: (response as T) ?? undefined,
        };
      }),
    );
  }
}
