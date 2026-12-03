#!/usr/bin/env node
/**
 * Starts the catalog-app Vite dev server and opens /defense.
 * Picks a free port (does not assume 5173).
 */
import { createServer } from 'net';
import { spawn } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const APP = join(ROOT, 'catalog-app');

function findFreePort(start = 5173) {
  return new Promise((resolve, reject) => {
    const tryPort = (port, attemptsLeft) => {
      const srv = createServer();
      srv.unref();
      srv.on('error', (err) => {
        if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
          tryPort(port + 1, attemptsLeft - 1);
        } else {
          reject(err);
        }
      });
      srv.listen(port, '127.0.0.1', () => {
        const { port: p } = srv.address();
        srv.close(() => resolve(p));
      });
    };
    tryPort(start, 40);
  });
}

function openBrowser(url) {
  const platform = process.platform;
  let cmd;
  let args;
  if (platform === 'darwin') {
    cmd = 'open';
    args = [url];
  } else if (platform === 'win32') {
    cmd = 'cmd';
    args = ['/c', 'start', '', url];
  } else {
    cmd = 'xdg-open';
    args = [url];
  }
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
  } catch {
    // Browser open is best-effort.
  }
}

async function main() {
  if (!existsSync(join(APP, 'package.json'))) {
    console.error('catalog-app/package.json not found');
    process.exit(1);
  }

  const port = await findFreePort(5173);
  const url = `http://127.0.0.1:${port}/defense`;

  console.log('');
  console.log('══════════════════════════════════════════════');
  console.log('  INP Shop — локальна демонстрація');
  console.log('══════════════════════════════════════════════');
  console.log(`  Панель демо:       ${url}`);
  console.log(`  Базовий каталог:   http://127.0.0.1:${port}/?mode=baseline`);
  console.log(`  Оптимізований:     http://127.0.0.1:${port}/?mode=optimized`);
  console.log('  Зупинка: Ctrl+C');
  console.log('══════════════════════════════════════════════');
  console.log('');

  const child = spawn(
    'npx',
    ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: APP,
      stdio: 'inherit',
      shell: true,
      env: { ...process.env, BROWSER: 'none' },
    },
  );

  let opened = false;
  const openOnce = () => {
    if (opened) return;
    opened = true;
    openBrowser(url);
  };

  // Give Vite a moment, then open. Also retry briefly.
  setTimeout(openOnce, 1500);
  setTimeout(openOnce, 3500);

  const shutdown = () => {
    child.kill('SIGTERM');
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
