// Đóng gói API (đã build bằng `nest build`) thành 1 file cho Netlify Function.
// Đầu vào: dist/src/lambda.js. Đầu ra: ../netlify/functions/api.js (gốc repo).
// Dùng bản JS do tsc sinh ra vì esbuild không giữ được emitDecoratorMetadata mà Nest cần.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(here, '..');
const outfile = path.resolve(serverDir, '../netlify/functions/api.js');

// Gói Nest/pg chỉ require khi có cài (bọc try/catch). Không cài thì thay bằng
// module ném lỗi "không tìm thấy" để code gốc tự bỏ qua như bình thường.
const OPTIONAL = [
  '@nestjs/microservices',
  '@nestjs/microservices/microservices-module',
  '@nestjs/websockets',
  '@nestjs/websockets/socket-module',
  '@nestjs/platform-socket.io',
  '@fastify/static',
  '@fastify/view',
  'class-transformer/storage',
  'pg-native',
  'swagger-ui-express',
];

const optionalStub = {
  name: 'optional-stub',
  setup(b) {
    const filter = new RegExp(
      '^(' + OPTIONAL.map((m) => m.replace(/[/.]/g, '\\$&')).join('|') + ')$',
    );
    b.onResolve({ filter }, (args) => ({ path: args.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => ({
      contents: `const e = new Error("Cannot find module '${args.path}'"); e.code = 'MODULE_NOT_FOUND'; throw e;`,
      loader: 'js',
    }));
  },
};

await build({
  entryPoints: [path.join(serverDir, 'dist/src/lambda.js')],
  outfile,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  minify: false,
  sourcemap: false,
  keepNames: true, // Nest dựa vào tên class (DI, metadata)
  legalComments: 'none',
  logLevel: 'warning',
  plugins: [optionalStub],
});

console.log('Đã đóng gói function:', path.relative(process.cwd(), outfile));
