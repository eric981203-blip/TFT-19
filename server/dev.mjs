import { spawn } from 'node:child_process';

const serverProc = spawn('node', ['server/index.mjs'], { stdio: 'inherit', shell: true });
const viteProc = spawn('npx', ['vite'], { stdio: 'inherit', shell: true });

function shutdown() {
  serverProc.kill();
  viteProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
