import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';

// Tạo (hoặc đặt lại mật khẩu) tài khoản SUPERADMIN duy nhất.
//   SEED_SUPERADMIN_USERNAME  (mặc định: superadmin)
//   SEED_SUPERADMIN_PASSWORD  (bắt buộc, tối thiểu 8 ký tự)
// SEED_DEMO=1: thêm 1 admin + 1 khách hàng mẫu, chỉ dùng cho máy local.

const adapter = new PrismaPg({
  connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function upsertUser(acc: {
  username: string;
  password: string;
  fullName: string;
  role: 'SUPERADMIN' | 'ADMIN' | 'USER';
}) {
  const passwordHash = await bcrypt.hash(acc.password, 10);
  await prisma.user.upsert({
    where: { username: acc.username },
    update: { passwordHash, role: acc.role, status: 'ACTIVE' },
    create: {
      username: acc.username,
      passwordHash,
      role: acc.role,
      status: 'ACTIVE',
      fullName: acc.fullName,
    },
  });
  console.log(`Seeded ${acc.role.padEnd(10)} -> ${acc.username}`);
}


// Bảng giá đề xuất (2026-12-23). Chỉ tạo khi chưa có: giá admin đã sửa không bị ghi đè.
// free: tài khoản chưa mua gói (hoặc gói đã hết hạn) dùng hạn mức này; không bán, không cấp.
const PLANS = [
  { code: 'free', name: 'Free', tagline: 'Đủ editor để làm thử, chưa có clip AI', priceVnd: 0, durationDays: 0, maxProjects: 1, maxSeconds: 10, resolutions: ['720p'], watermark: true, aiClips: 0, brand: false, clientWork: 'no', storageMb: 500, sortOrder: 0 },
  { code: 'day', name: 'Ngày', tagline: 'Làm gấp một video trong ngày', priceVnd: 29000, durationDays: 1, maxProjects: 2, maxSeconds: 30, resolutions: ['720p'], watermark: false, aiClips: 0, brand: false, clientWork: 'no', storageMb: 1000, sortOrder: 1 },
  { code: 'week', name: 'Tuần', tagline: 'Chạy thử một đợt quảng cáo', priceVnd: 99000, durationDays: 7, maxProjects: 5, maxSeconds: 60, resolutions: ['720p', '1080p'], watermark: false, aiClips: 2, brand: false, clientWork: 'no', storageMb: 3000, sortOrder: 2 },
  { code: 'month', name: 'Tháng', tagline: 'Đăng video đều mỗi tuần', priceVnd: 249000, durationDays: 30, maxProjects: 20, maxSeconds: 90, resolutions: ['720p', '1080p'], watermark: false, aiClips: 10, brand: true, clientWork: 'yes', storageMb: 10000, highlight: true, sortOrder: 3 },
  { code: 'year', name: 'Năm', tagline: 'Rẻ nhất mỗi tháng, giữ giá cả năm', priceVnd: 1990000, compareVnd: 2988000, durationDays: 365, maxProjects: null, maxSeconds: 180, resolutions: ['720p', '1080p', '4K'], watermark: false, aiClips: 150, brand: true, clientWork: 'multi', storageMb: 100000, sortOrder: 4 },
];

async function seedPlans() {
  for (const p of PLANS) {
    await prisma.plan.upsert({ where: { code: p.code }, update: {}, create: p });
  }
  console.log(`Seeded plans     -> ${PLANS.map((p) => p.code).join(', ')}`);
}

async function main() {
  const password = process.env.SEED_SUPERADMIN_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error('Đặt SEED_SUPERADMIN_PASSWORD (tối thiểu 8 ký tự) trước khi seed');
  }

  const username = process.env.SEED_SUPERADMIN_USERNAME || 'superadmin';
  const others = await prisma.user.count({
    where: { role: 'SUPERADMIN', NOT: { username } },
  });
  if (others > 0) {
    throw new Error('Đã có tài khoản SUPERADMIN khác. Hệ thống chỉ cho 1 SUPERADMIN.');
  }

  await upsertUser({ username, password, fullName: 'Quản trị cao nhất', role: 'SUPERADMIN' });
  await seedPlans();

  if (process.env.SEED_DEMO === '1') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SEED_DEMO chỉ dùng ở máy local');
    }
    await upsertUser({ username: 'admin', password: 'Demo@123', fullName: 'Quản trị viên', role: 'ADMIN' });
    await upsertUser({ username: 'khachhang', password: 'Demo@123', fullName: 'Khách hàng mẫu', role: 'USER' });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e instanceof Error ? e.message : e);
    await prisma.$disconnect();
    process.exit(1);
  });
