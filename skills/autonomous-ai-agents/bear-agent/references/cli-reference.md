# Bear CLI Reference

Live sources when anything looks stale: `bear --help`, `hermes <command> --help`,
https://github.com/RPxGoon/bear-agent/blob/main/website/docs/reference/cli-commands.md

### Global Flags

```
hermes [flags] [command]        (no subcommand = interactive chat)

  --version, -V             Show version
  -z, --oneshot PROMPT      One-shot: print ONLY the final response (for scripts/pipes)
  -m MODEL  --provider P    Model/provider override for this invocation
  -t, --toolsets LIST       Comma-separated toolsets for this invocation
  --resume, -r SESSION      Resume session by ID or title
  --continue, -c [NAME]     Resume by name, or most recent session
  --worktree, -w            Isolated git worktree mode (parallel agents)
  --skills, -s SKILL        Preload skills (comma-separate or repeat)
  --profile, -p NAME        Use a named profile
  --yolo                    Skip dangerous command approval
  --tui / --cli             Force the Ink TUI / classic REPL
  --ignore-rules            Skip AGENTS.md/SOUL.md/memory/skill injection
  --safe-mode               Disable ALL customizations (troubleshooting)
  --pass-session-id         Include session ID in system prompt
```

### Chat

```
bear chat [flags]
  -q, --query TEXT          Single query, non-interactive
  --image PATH              Attach a local image to a single query
  -Q, --quiet               Suppress banner, spinner, tool previews
  --checkpoints             Enable filesystem checkpoints (/rollback)
  --max-turns N             Cap tool-calling iterations
  --source TAG              Session source tag (default: cli)
```
(plus the global flags above)

### Configuration

```
bear setup [section]      Wizard (model|tts|terminal|gateway|tools|agent)
bear model                Interactive model/provider picker
bear fallback [add|remove|list]  Fallback provider chain
bear config [show|edit|get|set|unset|path|env-path|check|migrate]
bear login / logout       OAuth sign-in / clear stored auth
bear doctor [--fix]       Check dependencies and config
bear status [--full]      Component summary (--full: every section)
```

### Tools & Skills

```
bear tools [list|enable NAME|disable NAME]   Per-platform toolsets (curses UI with no args)

bear skills list|browse|search QUERY|inspect ID
bear skills install ID    Hub identifier OR a direct https://…/SKILL.md URL
bear skills config        Enable/disable skills per platform
bear skills check|update|uninstall|publish PATH
bear skills tap add REPO  Add a GitHub repo as a skill source
bear bundles              Skill bundles (one /<name> alias loads several skills)
```

### MCP Servers

```
bear mcp add NAME (--url or --command) | remove | list | test NAME
bear mcp add NAME --url URL --auth oauth   Remote server with OAuth sign-in
bear mcp configure NAME             Toggle tool selection
bear mcp-serve                      Run Bear as an MCP server (mcp-serve plugin)
```
Details (transport, tool discovery): `references/native-mcp.md`.

### Gateway (Messaging Platforms)

```
bear gateway run|install|start|stop|restart|status|setup
```

20+ platforms: Telegram, Discord, Slack, WhatsApp (Baileys + Business Cloud API), iMessage (Photon — `bear photon setup`), Signal, Email, SMS, Matrix, Mattermost, Teams, LINE, SimpleX, ntfy, Google Chat, Home Assistant, DingTalk, Feishu, WeCom, Weixin, API Server, Webhooks. Open WebUI connects via the API Server adapter. Most adapters ship under `plugins/platforms/`.
Docs: https://github.com/RPxGoon/bear-agent/blob/main/website/docs/user-guide/messaging/index.md

### Sessions

```
bear sessions list|browse|rename ID TITLE|delete ID|export OUT|prune|stats
```

### Cron / Webhooks

```
bear cron list|create SCHED|edit ID|pause|resume|run ID|remove|status
    Schedules: '30m', 'every 2h', '0 9 * * *', ISO timestamp
bear webhook subscribe NAME|list|remove NAME|test NAME
```
Webhook payloads/routes: `references/webhooks.md`.

### Profiles

```
bear profile list|create NAME (--clone|--clone-all|--clone-from)|use|show|delete
bear profile rename A B | alias NAME | export NAME | import FILE
bear profile migrate-identity A B   Retry a completed rename's session/routing identity migration
```

### Credentials & Pools

```
bear auth                 Interactive credential manager
bear auth add [PROVIDER]  Add OAuth or API-key credential (nous, openai-codex, qwen-oauth, …)
bear auth list|remove P IDX|reset PROVIDER|status
```
Multiple credentials per provider form a pool that rotates automatically and skips exhausted keys.

### Other

```
bear desktop / gui        Native desktop app
bear dashboard            Web admin panel + embedded chat (--stop / --status)
bear proxy                OpenAI-compatible local proxy backed by an OAuth provider
bear portal               Quick setup / sign in via Nous Portal
bear kanban <verb>        Multi-agent work-queue board
bear project              Named multi-folder workspaces (see references/projects-and-folders.md)
bear skin list|use|set    Switch/tweak skins (see references/themes.md)
bear pets <verb>          Pet mascots (see references/petdex.md)
bear memory setup|status|off|reset   Memory provider
bear secrets bitwarden|onepassword   External secret stores
bear moa                  Mixture-of-Agents slots
bear hooks / security / backup / import / checkpoints / console
bear logs [-f] [errors]   View agent/error logs
bear send                 One-off message through a gateway platform
bear pairing / plugins / insights / journey / computer-use
bear acp                  ACP server (IDE integration)
bear completion bash|zsh|fish
bear update / uninstall
```

Plugin- and provider-supplied subcommands (e.g. `bear photon setup`) only appear once their plugin is installed/active. Importing from OpenClaw, Claude Code, Codex CLI or Cursor (`bear import-agent <agent>`, plus the older `bear claw migrate|cleanup`) comes from the `agent-importers` plugin; a fresh `bear setup` that finds one of those agents offers to install it.

### Where to Find Things

| Looking for... | Location |
|---|---|
| Config options | `bear config edit` · [Configuration docs](https://github.com/RPxGoon/bear-agent/blob/main/website/docs/user-guide/configuration.md) |
| Tools / toolsets | `bear tools list` · [Tools reference](https://github.com/RPxGoon/bear-agent/blob/main/website/docs/reference/tools-reference.md) |
| Skills catalog | `bear skills browse` · [Skills catalog](https://github.com/RPxGoon/bear-agent/blob/main/website/docs/reference/skills-catalog.md) |
| Provider setup | `bear model` · [Providers guide](https://github.com/RPxGoon/bear-agent/blob/main/website/docs/integrations/providers.md) |
| Env variables | `bear config env-path` · [Env vars reference](https://github.com/RPxGoon/bear-agent/blob/main/website/docs/reference/environment-variables.md) |
| Gateway logs | `~/.bear/logs/gateway.log` (or `bear logs`) |
| Sessions | `bear sessions browse` (reads state.db) |
