import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatDoctorCommand, initSetup } from '../../../skills/log-task/scripts/lib/init.mjs';

const assetsDir = fileURLToPath(new URL('../../../skills/log-task/assets', import.meta.url));
const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lt-init-')), 'data');

test('creates the config and env files with the email filled in', () => {
  const dataDir = tmp();
  const actions = initSetup({ dataDir, assetsDir, email: 'dev@corp.vn' });
  assert.deepEqual(actions.map((a) => a.status), ['created', 'created']);
  const config = fs.readFileSync(path.join(dataDir, 'projects.json'), 'utf8');
  assert.ok(config.includes('dev@corp.vn'));
  assert.ok(!config.includes('you@example.com'));
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(path.join(dataDir, 'eoffice.env')).mode & 0o777, 0o600);
  }
  assert.ok(JSON.parse(config));
});

test('never overwrites existing files', () => {
  const dataDir = tmp();
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'projects.json'), '{"mine":true}');
  fs.writeFileSync(path.join(dataDir, 'eoffice.env'), 'EOFFICE_ACCESS_TOKEN=keep\n');
  const actions = initSetup({ dataDir, assetsDir, email: 'dev@corp.vn' });
  assert.deepEqual(actions.map((a) => a.status), ['kept', 'kept']);
  assert.equal(fs.readFileSync(path.join(dataDir, 'projects.json'), 'utf8'), '{"mine":true}');
  assert.equal(fs.readFileSync(path.join(dataDir, 'eoffice.env'), 'utf8'), 'EOFFICE_ACCESS_TOKEN=keep\n');
});

test('keeps the placeholder when no email is given', () => {
  const dataDir = tmp();
  initSetup({ dataDir, assetsDir });
  assert.ok(fs.readFileSync(path.join(dataDir, 'projects.json'), 'utf8').includes('you@example.com'));
});

test('the generated env file offers the task link template as a commented example', () => {
  const dataDir = tmp();
  initSetup({ dataDir, assetsDir });
  assert.match(fs.readFileSync(path.join(dataDir, 'eoffice.env'), 'utf8'), /^# EOFFICE_TASK_URL_TEMPLATE=\{origin\}\/work-normal-normal\/view\?ID=\{id\}$/m);
});

test('formats the doctor command with literal shell metacharacters in the skill directory', () => {
  const windows = "C:\\Dự án O'Brien $cash `docs`\\scripts\\doctor.mjs";
  assert.equal(formatDoctorCommand(windows, 'win32'), "node 'C:\\Dự án O''Brien $cash `docs`\\scripts\\doctor.mjs'");
  const posix = "/Dự án O'Brien $cash `docs`/scripts/doctor.mjs";
  assert.equal(formatDoctorCommand(posix, 'darwin'), "node '/Dự án O'\\''Brien $cash `docs`/scripts/doctor.mjs'");
});

test('the init CLI prints the doctor command for the installed skill directory', (t) => {
  const dataDir = tmp();
  t.after(() => fs.rmSync(path.dirname(dataDir), { recursive: true, force: true }));
  const script = fs.realpathSync(path.join(assetsDir, '..', 'scripts', 'init.mjs'));
  const result = spawnSync(process.execPath, [script, '--email', 'dev@example.com'], {
    env: { ...process.env, LOG_TASK_HOME: dataDir },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  const command = formatDoctorCommand(path.join(path.dirname(script), 'doctor.mjs'));
  assert.ok(result.stdout.split(/\r?\n/).some((line) => line.startsWith('Next: ') && line.endsWith(command)), result.stdout);
});
