import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as fs from 'node:fs';
import * as path from 'node:path';

// Dùng chung cho backup.ts / restore.ts.
// Bản sao lưu là JSON thuần (không phụ thuộc Postgres/Neon), nên sau này đổi
// sang nhà cung cấp khác vẫn nạp lại được bằng `pnpm db:restore`.

export const BACKUP_FORMAT = 'skyreel-backup';
export const BACKUP_VERSION = 1;

// Thứ tự nạp: bảng cha trước, bảng con sau (xoá thì ngược lại).
export const MODEL_ORDER = [
  'User',
  'RefreshToken',
  'Plan',
  'Subscription',
  'Order',
  'Tag',
  'UserTag',
  'CrmTask',
  'WebsiteSetting',
  'AuditLog',
] as const;
export type ModelName = (typeof MODEL_ORDER)[number];

export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  version: number;
  createdAt: string;
  source: string; // host CSDL lúc sao lưu (không kèm mật khẩu)
  counts: Record<string, number>;
  tables: Record<string, Record<string, unknown>[]>;
};

export function connectionString(): string {
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('Thiếu DATABASE_URL (hoặc DIRECT_URL) trong .env');
  return url;
}

export function describeSource(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.port ? ':' + u.port : ''}${u.pathname}`;
  } catch {
    return 'không rõ';
  }
}

export function createClient(): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: connectionString() }),
  });
}

export function backupDir(): string {
  return path.resolve(process.env.BACKUP_DIR || path.join(__dirname, '..', 'backups'));
}

/** Tên delegate Prisma: User -> user, UserProgress -> userProgress */
export function delegate(prisma: PrismaClient, model: ModelName): any {
  return (prisma as any)[model[0].toLowerCase() + model.slice(1)];
}

/** Trường DateTime / Json của từng bảng, đọc từ schema đã generate. */
export function fieldTypes(model: ModelName) {
  const m = Prisma.dmmf.datamodel.models.find((x) => x.name === model);
  if (!m) throw new Error(`Không thấy bảng ${model} trong schema`);
  const scalar = m.fields.filter((f) => f.kind === 'scalar' || f.kind === 'enum');
  return {
    names: scalar.map((f) => f.name),
    dates: scalar.filter((f) => f.type === 'DateTime').map((f) => f.name),
    jsons: scalar.filter((f) => f.type === 'Json').map((f) => f.name),
    autoId: scalar.some((f) => f.name === 'id' && f.type === 'Int'),
  };
}

export async function writeBackup(prisma: PrismaClient, label = 'backup'): Promise<string> {
  const tables: BackupFile['tables'] = {};
  const counts: BackupFile['counts'] = {};
  for (const model of MODEL_ORDER) {
    const rows = await delegate(prisma, model).findMany();
    tables[model] = rows;
    counts[model] = rows.length;
  }
  const data: BackupFile = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    source: describeSource(connectionString()),
    counts,
    tables,
  };
  const dir = backupDir();
  fs.mkdirSync(dir, { recursive: true });
  const stamp = data.createdAt.replace(/[:]/g, '-').replace(/\..+$/, '');
  const file = path.join(dir, `${label}-${stamp}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 1));
  return file;
}
