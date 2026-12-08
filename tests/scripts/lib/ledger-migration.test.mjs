import { test } from 'node:test';
import assert from 'node:assert/strict';
import { posix, win32 } from 'node:path';
import { planLedgerMigration as plan } from '../../../skills/log-task/scripts/lib/ledger-migration.mjs';
import { resolveProject as resolve } from '../../../skills/log-task/scripts/lib/resolve-project.mjs';

const resolveProject = (config, cwd, options) => resolve(config, cwd, { pathApi: posix, ...options });
const planLedgerMigration = (resolved, options) => plan(resolved, { pathApi: posix, ...options });

const dataDir = '/skill';
const config = {
  '/w/nova': {
    type: 'group',
    platform: 'eoffice',
    gitEmails: [],
    params: {},
    children: { api: { params: { project: 'API' } }, web: { params: { project: 'WEB' } } },
  },
};
const existsIn = (files) => (p) => files.includes(p);

test('Windows group migration uses the standalone key and retains nested child destinations', () => {
  const group = 'C:/Work/My Group';
  const dataDir = String.raw`D:\log-task`;
  const child = win32.join(group, 'services', 'api');
  const standalone = resolve({ [child]: { platform: 'manual' } }, child, { dataDir, pathApi: win32 });
  const from = standalone.targets[0].ledgerPath;
  const to = win32.join(group, '.log-task', 'ledger', 'services', 'api.json');
  const resolved = resolve({
    [group]: { type: 'group', platform: 'manual', children: { 'services/api': { params: { project: 'API' } } } },
  }, child, { dataDir, pathApi: win32 });
  assert.equal(resolved.mode, 'child-run');
  assert.equal(resolved.targets[0].ledgerPath, to);
  assert.equal(resolved.targets[0].statePath, win32.join(group, '.log-task', 'state', 'services', 'api.json'));
  const available = plan(resolved, { dataDir, pathApi: win32, exists: existsIn([from]) });
  assert.deepEqual(available, { moves: [{ from, to, conflict: false }], legacyRoot: null });
  const migration = plan(resolved, { dataDir, pathApi: win32, exists: existsIn([from, to]) });
  assert.deepEqual(migration, { moves: [{ from, to, conflict: true }], legacyRoot: null });
});

test('plans a move for each child with an old skill-dir ledger', () => {
  const resolved = resolveProject(config, '/w/nova', { dataDir });
  const plan = planLedgerMigration(resolved, {
    dataDir,
    exists: existsIn(['/skill/ledger/w-nova-api.json']),
  });
  assert.deepEqual(plan.moves, [{
    from: '/skill/ledger/w-nova-api.json',
    to: '/w/nova/.log-task/ledger/api.json',
    conflict: false,
  }]);
  assert.equal(plan.legacyRoot, null);
});

test('flags a conflict when the destination already exists', () => {
  const resolved = resolveProject(config, '/w/nova', { dataDir });
  const plan = planLedgerMigration(resolved, {
    dataDir,
    exists: existsIn([
      '/skill/ledger/w-nova-web.json',
      '/w/nova/.log-task/ledger/web.json',
    ]),
  });
  assert.equal(plan.moves[0].conflict, true);
});

test('reports a legacy ledger keyed by the group root', () => {
  const resolved = resolveProject(config, '/w/nova', { dataDir });
  const plan = planLedgerMigration(resolved, {
    dataDir,
    exists: existsIn(['/skill/ledger/w-nova.json']),
  });
  assert.deepEqual(plan.moves, []);
  assert.equal(plan.legacyRoot, '/skill/ledger/w-nova.json');
});

test('a child run only plans for its own child', () => {
  const resolved = resolveProject(config, '/w/nova/web', { dataDir });
  const plan = planLedgerMigration(resolved, {
    dataDir,
    exists: existsIn(['/skill/ledger/w-nova-api.json', '/skill/ledger/w-nova-web.json']),
  });
  assert.deepEqual(plan.moves.map((m) => m.to), ['/w/nova/.log-task/ledger/web.json']);
});

test('standalone projects have nothing to migrate', () => {
  const resolved = resolveProject(
    { '/w/solo': { platform: 'manual', gitEmails: [], params: {} } },
    '/w/solo',
    { dataDir },
  );
  assert.deepEqual(planLedgerMigration(resolved, { dataDir, exists: () => true }), {
    moves: [],
    legacyRoot: null,
  });
});
