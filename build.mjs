/**
 * 构建脚本：把 src/client.js 包进 DSH 浏览器端 ModuleLoader 的注册格式。
 *
 * 输出 dist/client.js：
 *   window.__ModuleLoader__.load({
 *     id: "<包名>",
 *     factory: (require) => { <源码>; return module.exports; }
 *   });
 *
 * 与官方客户端包（@deepseek-ai/dsh-client-*）的 tsdown 产物格式一致；
 * 本插件零外部构建依赖，源码中 require() 由浏览器端 ModuleLoader 运行时解析。
 *
 * 用法：
 *   node build.mjs           # 构建一次
 *   node build.mjs --watch   # 监听 src 变化自动重建
 */

import { readFileSync, writeFileSync, mkdirSync, watchFile, unwatchFile } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const SRC = ROOT + 'src/client.js';
const DIST = ROOT + 'dist/client.js';
const WATCH = process.argv.includes('--watch');

const ID = JSON.parse(readFileSync(ROOT + 'package.json', 'utf8')).name;

function build() {
  const source = readFileSync(SRC, 'utf8');
  const bundle =
    'window.__ModuleLoader__.load({\n' +
    '\tid: ' + JSON.stringify(ID) + ',\n' +
    '\tfactory: (require) => {\n' +
    '\t\tvar module = { exports: {} };\n' +
    '\t\tvar exports = module.exports;\n' +
    source.split('\n').map((line) => '\t\t' + line).join('\n') + '\n' +
    '\t\treturn module.exports;\n' +
    '\t}\n' +
    '});\n';
  mkdirSync(ROOT + 'dist', { recursive: true });
  writeFileSync(DIST, bundle, 'utf8');
  const size = Buffer.byteLength(bundle, 'utf8');
  console.log(`[build] ${ID} -> dist/client.js (${(size / 1024).toFixed(1)} KiB)`);
}

build();

if (WATCH) {
  console.log('[watch] watching src/client.js…');
  watchFile(SRC, { interval: 200 }, (curr, prev) => {
    if (curr.mtimeMs !== prev.mtimeMs) build();
  });
  process.on('SIGINT', () => { unwatchFile(SRC); process.exit(0); });
}
