import { createHash } from 'node:crypto';
import * as path from 'node:path';

const DEFAULT_LOG_DIR = '.log-task';

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

export function ledgerKey(projectPath, pathApi = path) {
  if (pathApi.sep === '\\' && pathApi.isAbsolute(projectPath)) {
    const identity = pathApi.resolve(projectPath).toLowerCase();
    // An encoded absolute path can exceed the Windows filename component limit.
    return `win-${createHash('sha256').update(identity).digest('hex')}`;
  }
  return projectPath.replace(/^\/+/, '').replaceAll('/', '-');
}

function isInside(root, target, pathApi) {
  const rel = pathApi.relative(root, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${pathApi.sep}`) && !pathApi.isAbsolute(rel));
}

function longest(paths) {
  return paths.reduce((a, b) => (b.length > a.length ? b : a));
}

export function assertSingleOwner(config, pathApi = path) {
  const owners = new Map();
  for (const [key, entry] of Object.entries(config)) {
    const paths = entry.type === 'group'
      ? Object.keys(entry.children ?? {}).map((name) => {
          const child = pathApi.resolve(key, name);
          if (pathApi.sep === '\\' && !isInside(key, child, pathApi)) {
            throw new ConfigError(`Child "${name}" must be inside ${key}`);
          }
          return child;
        })
      : [key];
    for (const p of paths) {
      const identity = pathApi.sep === '\\' ? pathApi.resolve(p).toLowerCase() : p;
      const previous = owners.get(identity);
      if (previous) {
        throw new ConfigError(`${p} is declared by both ${previous} and ${key}`);
      }
      owners.set(identity, key);
    }
  }
}

function buildChild(groupKey, group, name, logRoot, pathApi) {
  const params = { ...group.params, ...group.children[name].params };
  if (typeof params.project !== 'string' || params.project.trim() === '') {
    throw new ConfigError(`Child "${name}" of ${groupKey} has no params.project`);
  }
  const childPath = pathApi.resolve(groupKey, name);
  const relativePath = pathApi.relative(groupKey, childPath);
  // Keep existing nested child ledgers at their relative paths on Windows.
  const file = `${ledgerKey(relativePath, pathApi)}.json`;
  return {
    name: relativePath,
    path: childPath,
    platform: group.platform,
    gitEmails: group.children[name].gitEmails ?? group.gitEmails ?? [],
    params,
    rules: { ...group.rules, ...group.children[name].rules },
    ledgerPath: pathApi.join(logRoot, 'ledger', file),
    statePath: pathApi.join(logRoot, 'state', file),
  };
}

export function resolveProject(config, cwd, { dataDir, pathApi = path }) {
  assertSingleOwner(config, pathApi);
  const matching = Object.keys(config).filter((key) => isInside(key, cwd, pathApi));
  if (matching.length === 0) {
    throw new ConfigError(`No project configured for ${cwd}`);
  }
  const key = longest(matching);
  const entry = config[key];

  if (entry.type !== 'group') {
    const file = `${ledgerKey(key, pathApi)}.json`;
    return {
      mode: 'standalone',
      key,
      groupRoot: null,
      logRoot: null,
      targets: [{
        name: key,
        path: key,
        platform: entry.platform,
        gitEmails: entry.gitEmails ?? [],
        params: entry.params ?? {},
        ledgerPath: pathApi.join(dataDir, 'ledger', file),
        rules: entry.rules ?? {},
        statePath: pathApi.join(dataDir, 'state', file),
      }],
    };
  }

  const names = Object.keys(entry.children ?? {});
  if (names.length === 0) {
    throw new ConfigError(`Group ${key} has no children`);
  }
  const logRoot = pathApi.resolve(key, entry.logDir ?? DEFAULT_LOG_DIR);
  const hit = names.filter((name) => isInside(pathApi.resolve(key, name), cwd, pathApi));

  if (hit.length > 0) {
    const name = longest(hit);
    return {
      mode: 'child-run', key, groupRoot: key, logRoot,
      targets: [buildChild(key, entry, name, logRoot, pathApi)],
    };
  }
  return {
    mode: 'group-run', key, groupRoot: key, logRoot,
    targets: names.map((name) => buildChild(key, entry, name, logRoot, pathApi)),
  };
}
