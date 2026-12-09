# log-task

`log-task` records completed work in eOffice, Lark, or a local ledger. The installable skill lives in `skills/log-task/`. Keep repository tooling, tests, and project notes at the repo root or in their existing directories.

## Development

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for repository layout and conventions.
- Use the Node.js version range in [package.json](package.json) and the Node standard library. Run `npm test` from the repository root before committing code changes.
- Read [SKILL.md](skills/log-task/SKILL.md) before changing the agent procedure. For platform-specific behavior, consult the corresponding file in [references](skills/log-task/references/).

## Data and platform changes

- Preserve data directory precedence and existing ledger paths when changing paths or migration. Keep tests isolated under a temporary `LOG_TASK_HOME` and use fixture credentials.
- For external writes, preserve the dry-run and explicit confirmation flow. Keep real tokens and session cookies out of fixtures, logs, and commits. Follow the [UAT checklist](docs/uat-checklist.md) when validating eOffice against a live environment.
- For Windows changes, follow the [PowerShell 7 guide in the README](README.md#windows-with-powershell-7-and-claude-code) and run the automated tests on Windows with the [Windows workflow](.github/workflows/windows-tests.yml). Report Windows path fixtures and native Windows runs separately.
