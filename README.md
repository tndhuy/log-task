# log-task

Turn completed work from Git commits, Claude Code history, and checkpoints into task records. Run `/log-task` in your agent, choose a date range, and review the draft before any write. The project configuration determines where tasks go.

| Platform | Destination | Setup |
|---|---|---|
| `manual` | Markdown draft and local ledger | [Manual guide](skills/log-task/references/manual.md) |
| `eoffice-api` | eOffice tasks and progress reports | [eOffice guide](skills/log-task/references/eoffice-api.md) |
| `lark` | A Lark Base table | [Lark guide](skills/log-task/references/lark.md) |

## Quick start

You need Node.js 22.13 or later, Git, and an agent that supports skills. For Windows, follow the [PowerShell steps](#windows-with-powershell-7-and-claude-code).

1. Install and initialize the skill. This example installs it globally for Claude Code.

   ```bash
   npx skills add tndhuy/log-task -a claude-code -g -y
   node "$HOME/.claude/skills/log-task/scripts/init.mjs"
   ```

   To pick another agent interactively, run `npx skills add tndhuy/log-task` and use the script path the installer reports.

2. Edit `projects.json` in the data directory. For a first run, use `"platform": "manual"` and set `gitEmails` to the email addresses on your commits. See [Project configuration](#project-configuration) for groups and other platforms.

3. From your project directory, check the setup and run `/log-task` in your agent.

   ```bash
   node "$HOME/.claude/skills/log-task/scripts/doctor.mjs"
   ```

   Give the date range, review the draft, and approve it when ready. The ledger filters out work already recorded.

## Windows with PowerShell 7 and Claude Code

Open PowerShell 7 with Node.js, Git for Windows, and Claude Code available on your PATH.

```powershell
npx.cmd skills add tndhuy/log-task -a claude-code -g -y
$skill = Join-Path $HOME '.claude/skills/log-task'
node (Join-Path $skill 'scripts/init.mjs')
```

Use the path the installer reports if it differs. Edit `projects.json` in the data directory. Save it as UTF-8 and use an absolute project key such as `"C:/Work/My Project"`.

From the project directory, check the setup and launch Claude Code.

```powershell
node (Join-Path $skill 'scripts/doctor.mjs')
$env:CLAUDE_CODE_USE_POWERSHELL_TOOL = '1'
claude
```

Run `/log-task` in Claude Code. The Windows scope covers local drives, manual logging, and eOffice with credentials supplied to the process. Lark was checked with a CLI stub. A native Windows smoke test is pending.

## Project configuration

`init.mjs` creates starter files and prints their location. It preserves files already present. The usual location is `~/.config/log-task`. To use another directory, set `LOG_TASK_HOME` to an absolute path before running `init` or launching the agent.

In `projects.json`, use an absolute path as the key for each project. If `doctor` cannot match the project, check the path it reports against the key. For a folder that contains multiple repos, use a `"type": "group"` entry with a `children` map. Start from the [example configuration](skills/log-task/assets/projects.json.example).
On Windows, each child must resolve to a path inside its group folder.

- **Manual** needs only the project path, platform, and commit email addresses.
- **Lark** needs `lark-cli` on PATH and the Base token, table ID, and title prefix in project `params`.
- **eOffice** needs a project reference or ID, project rules, and credentials. See the [eOffice guide](skills/log-task/references/eoffice-api.md) for project mapping and account naming.

Update the skill with `npx skills update log-task`. Keep your configuration in the external data directory so the installer can replace the skill safely.

### eOffice credentials and writes

Set `EOFFICE_BASE_URL` to the target origin. Supply an integration token with `EOFFICE_ACCESS_TOKEN` or pass `EOFFICE_SESSION_COOKIE` through the process environment. Use [`eoffice.env`](skills/log-task/assets/env.example) for persistent settings. Exported shell values take precedence over the file. On macOS and Linux, `--session-from brave|chrome` can also use a signed-in browser profile.

For manual credential entry on Windows, launch Claude Code from this PowerShell block.

```powershell
$env:CLAUDE_CODE_USE_POWERSHELL_TOOL = '1'
$env:EOFFICE_SESSION_COOKIE = [System.Net.NetworkCredential]::new('', (Read-Host 'eOffice session cookie' -AsSecureString)).Password
try {
    claude
} finally {
    $env:EOFFICE_SESSION_COOKIE = $null
}
```

For a token, replace both uses of `EOFFICE_SESSION_COOKIE` with `EOFFICE_ACCESS_TOKEN` and change the prompt to `'eOffice access token'`. With only a cookie, use `create --via session` for flat tasks with progress reports when the signed-in user is an assignee. See the [eOffice guide](skills/log-task/references/eoffice-api.md) for operations that require a token, online diagnostics, and environment overrides.

Review the eOffice dry run before applying. Writes to hosts outside the UAT allowlist require explicit production authorization for that run.

## Development

Run `npm test` from the repository root. The suite uses Node's built-in test runner and needs no package install. See the [Windows workflow](.github/workflows/windows-tests.yml) and [contribution guide](CONTRIBUTING.md).

## License

[MIT](LICENSE)
