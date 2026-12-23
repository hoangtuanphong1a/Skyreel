import { Prisma } from '@prisma/client';
import * as fs from 'node:fs';
import {
  BACKUP_FORMAT,
  BackupFile,
  MODEL_ORDER,
  createClient,
  delegate,
  describeSource,
  connectionString,
  fieldTypes,
  writeBackup,
} from './db-io';

// pnpm db:restore <file.json> --yes
// Nạp bản sao lưu vào CSDL trong .env (DIRECT_URL hoặc DATABASE_URL).
// THAY THẾ toàn bộ dữ liệu hiện có. Trước khi xoá, tự sao lưu dữ liệu đang có
// thành backups/before-restore-<thời gian>.json để còn đường lùi.
// CSDL đích phải đã có bảng: chạy `pnpm db:migrate` trước.

async function main() {
  const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
  const confirmed = process.argv.includes('--yes');
  if (!file) throw new Error('Cách dùng: pnpm db:restore <file.json> --yes');

  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as BackupFile;
  if (data.format !== BACKUP_FORMAT) throw new Error('File không phải bản sao lưu của hệ thống này');

  const target = describeSource(connectionString());
  console.log(`Bản sao lưu: ${data.createdAt} (từ ${data.source})`);
  console.log('Số dòng:', data.counts);
  console.log(`CSDL đích: ${target}`);
  if (!confirmed) {
    console.log('\nChưa làm gì. Thêm --yes để xoá dữ liệu ở CSDL đích và nạp bản này.');
    return;
  }

  const prisma = createClient();
  try {
    const safety = await writeBackup(prisma, 'before-restore');
    console.log('Đã lưu dữ liệu cũ của CSDL đích:', safety);

    await prisma.$transaction(
      async (tx) => {
        for (const model of [...MODEL_ORDER].reverse()) {
          await delegate(tx as any, model).deleteMany();
        }
        for (const model of MODEL_ORDER) {
          const rows = data.tables[model] ?? [];
          if (!rows.length) continue;
          const t = fieldTypes(model);
          const prepared = rows.map((row) => {
            const out: Record<string, unknown> = {};
            for (const name of t.names) {
              if (!(name in row)) continue;
              let v = row[name];
              if (v !== null && t.dates.includes(name)) v = new Date(v as string);
              if (v === null && t.jsons.includes(name)) v = Prisma.DbNull;
              out[name] = v;
            }
            return out;
          });
          await delegate(tx as any, model).createMany({ data: prepared });
          // Postgres: đẩy bộ đếm id tự tăng lên sau id lớn nhất vừa nạp.
          if (t.autoId) {
            await tx.$executeRawUnsafe(
              `SELECT setval(pg_get_serial_sequence('"${model}"', 'id'), COALESCE((SELECT MAX(id) FROM "${model}"), 1), (SELECT MAX(id) FROM "${model}") IS NOT NULL)`,
            );
          }
          console.log(`  ${model}: ${prepared.length} dòng`);
        }
      },
      { timeout: 120_000 },
    );
    console.log('Khôi phục xong.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
