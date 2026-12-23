import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { requestContextMiddleware } from './common/context/request-context';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

/**
 * Dựng app Nest với đủ cấu hình chung (prefix, cookie, CORS, pipe, filter).
 * Dùng chung cho cả chạy server thường (main.ts) và Netlify Function (lambda.ts).
 */
export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  // Ảnh QR Zalo gửi dạng data URL nên cần giới hạn body lớn hơn mặc định 100 KB.
  app.useBodyParser('json', { limit: '2mb' });
  // Chạy sau proxy (Netlify): lấy đúng IP người dùng cho nhật ký.
  app.set('trust proxy', 1);

  app.setGlobalPrefix('api/v1');

  app.use(cookieParser());
  // Nhật ký ghi được IP + thiết bị cho mọi hành động (xem common/context/request-context.ts)
  app.use(requestContextMiddleware);

  const frontendOrigins = (
    process.env.FRONTEND_URL || 'http://localhost:5180,http://127.0.0.1:5180'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: frontendOrigins,
    credentials: true,
    // X-Device: thông tin máy (model, phiên bản HĐH) web gửi kèm để ghi nhật ký
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Device'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  return app;
}
