import { existsSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(projectRoot, '.env.local');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const useFakeProvider = process.argv.includes('--fake');

function parseEnvFile(contents) {
  const values = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const normalized = line.startsWith('export ') ? line.slice(7).trim() : line;
    const separator = normalized.indexOf('=');
    if (separator <= 0) continue;
    const key = normalized.slice(0, separator).trim();
    let value = normalized.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) values[key] = value;
  }
  return values;
}

const fileEnvironment = existsSync(envFile)
  ? parseEnvFile(readFileSync(envFile, 'utf8'))
  : {};
const environment = {
  ...fileEnvironment,
  ...process.env,
  ...(useFakeProvider ? { MAHJONG_AGENT_PROVIDER: 'fake' } : {}),
};
const provider = environment.MAHJONG_AGENT_PROVIDER || 'deepseek';

if (provider !== 'fake' && !environment.MAHJONG_AGENT_API_KEY && !environment.ANTHROPIC_API_KEY) {
  console.error('缺少 DeepSeek API 密钥。');
  console.error(`请复制 .env.example 为 .env.local，并填写 MAHJONG_AGENT_API_KEY。`);
  console.error('如果只想本地体验，可运行：npm run start:fake');
  process.exit(1);
}

console.log('正在构建麻将引擎与 Agent…');
const build = spawnSync(npmCommand, ['run', 'build'], {
  cwd: projectRoot,
  env: environment,
  stdio: 'inherit',
});
if (build.status !== 0) process.exit(build.status ?? 1);

const children = [];
let shuttingDown = false;

function start(name, args, cwd) {
  const child = spawn(npmCommand, args, {
    cwd,
    env: environment,
    stdio: 'inherit',
  });
  children.push(child);
  child.on('exit', code => {
    if (shuttingDown) return;
    console.error(`${name} 已退出${code === null ? '' : `（状态码 ${code}）`}，正在关闭其余服务。`);
    shutdown(code ?? 1);
  });
  return child;
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(exitCode), 250).unref();
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

start('麻将 Agent', ['run', 'agent:start'], projectRoot);
start('麻将联机服务', ['run', 'online:start'], projectRoot);
start('麻将客户端', ['run', 'dev', '--', '--host', '127.0.0.1'], path.join(projectRoot, 'Client'));

console.log('');
console.log(`启动模式：${provider === 'fake' ? '本地 Fake Agent' : 'DeepSeek Agent'}`);
console.log('客户端地址：http://127.0.0.1:5173/');
console.log('联机服务：http://127.0.0.1:8788/health');
console.log('按 Ctrl+C 可同时停止客户端、Agent 和联机服务。');
