import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { resolveDataDir } from '../../../skills/log-task/scripts/lib/data-dir.mjs';

const base = { home: resolve('/home/u'), skillDir: resolve('/skill'), exists: () => false };

test('LOG_TASK_HOME wins over everything', () => {
  const env = { LOG_TASK_HOME: resolve('/data/lt'), XDG_CONFIG_HOME: resolve('/xdg') };
  assert.equal(resolveDataDir({ ...base, env, exists: () => true }), env.LOG_TASK_HOME);
});

test('an existing projects.json beside the skill keeps working', () => {
  const exists = (p) => p === join(base.skillDir, 'projects.json');
  assert.equal(resolveDataDir({ ...base, env: {}, exists }), base.skillDir);
});

test('defaults to ~/.config/log-task', () => {
  assert.equal(resolveDataDir({ ...base, env: {} }), join(base.home, '.config', 'log-task'));
});

test('XDG_CONFIG_HOME is honoured', () => {
  const env = { XDG_CONFIG_HOME: resolve('/xdg') };
  assert.equal(resolveDataDir({ ...base, env }), join(env.XDG_CONFIG_HOME, 'log-task'));
});
