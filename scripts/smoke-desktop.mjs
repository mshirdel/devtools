import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';
import { resolve } from 'node:path';

const binary = resolve(
  'src-tauri',
  'target',
  'release',
  process.platform === 'win32' ? 'devtools.exe' : 'devtools',
);
const app = spawn(binary, { stdio: 'ignore' });
const exited = once(app, 'exit').then(([code, signal]) => ({ code, signal }));
const spawnError = once(app, 'error').then(([error]) => ({ error }));
const outcome = await Promise.race([exited, spawnError, delay(2500).then(() => null)]);

if (outcome !== null) {
  if ('error' in outcome) {
    throw outcome.error;
  }
  throw new Error(`Devtools exited before remaining open (code ${outcome.code}, signal ${outcome.signal})`);
}

app.kill();
await exited;
