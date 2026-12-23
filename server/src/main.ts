import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { createApp } from './app.factory';

async function bootstrap() {
  const app = await createApp();

  // Swagger chỉ mở khi chạy server thường, bản Netlify Function không kèm.
  const config = new DocumentBuilder()
    .setTitle('SkyReel API')
    .setDescription('Đăng nhập, người dùng, gói dịch vụ, cài đặt, nhật ký')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  await app.listen(
    process.env.PORT ?? 3000,
    process.env.LISTEN_HOST ?? '0.0.0.0',
  );
}

bootstrap();
