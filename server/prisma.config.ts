import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Lệnh prisma (migrate, studio) dùng DIRECT_URL nếu có (kết nối thẳng, không qua
// pooler, migrate cần), nếu không thì DATABASE_URL. Ứng dụng luôn dùng DATABASE_URL.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node prisma/seed.ts',
  },
  datasource: {
    url: process.env['DIRECT_URL'] || process.env['DATABASE_URL'],
  },
});
