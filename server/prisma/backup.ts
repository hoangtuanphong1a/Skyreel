import { createClient, writeBackup } from './db-io';

// pnpm db:backup
// Xuất toàn bộ dữ liệu ra server/backups/backup-<thời gian>.json
// (đổi thư mục bằng BACKUP_DIR, vd. một thư mục Google Drive/OneDrive để có bản ngoài máy).

async function main() {
  const prisma = createClient();
  try {
    const file = await writeBackup(prisma);
    console.log('Đã sao lưu:', file);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
