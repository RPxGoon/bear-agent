<p align="center">
  <img src="assets/banner.png" alt="Bear Agent: your own AI agent. Runs anywhere. Free and private." width="100%">
</p>

<p align="center">
  <b>Your own AI agent. It chats, codes, browses, remembers, runs on a schedule and answers you on every messaging app.</b>
</p>

<p align="center">
  <a href="https://discord.gg/WQxUfj9X5x"><img src="https://img.shields.io/badge/Discord-Join%20us-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Join the Discord"></a>
  <a href="website/docs"><img src="https://img.shields.io/badge/Docs-read-f5a524?style=for-the-badge" alt="Documentation"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License: MIT"></a>
</p>

---

Bear Agent is a personal AI agent you run yourself. It learns as it works: it writes skills from
experience, keeps a memory of what matters to you, and can search its own past conversations. Use
it from a browser control panel, the terminal, a desktop app, or message it from Telegram, Discord,
Slack, WhatsApp, Signal and more.

Use any model you like: **run one free and private on your own computer with LM Studio**, or bring
a key for OpenRouter, OpenAI, Anthropic, Google, and many others. Switch any time with `bear model`.

| | |
|---|---|
| **A control panel for everything** | Chat, models, sessions, files, skills, plugins, schedules, channels, keys and settings in one browser panel, with a Getting started guide built in. |
| **Free and private models** | One click to connect LM Studio, Ollama, llama.cpp, Jan, vLLM or any OpenAI-compatible server. No API key, nothing leaves your machine. |
| **Themes** | Bear Honey, Noir, Midnight Purple, Hacker, Synthwave, Aurora, Forest, Ember, Cyberpunk, Rose and more, switchable in one click. |
| **Lives where you do** | Telegram, Discord, Slack, WhatsApp, Signal, email and more from one gateway process, with voice memo transcription. |
| **Learns as it goes** | Agent-curated memory, skills it writes and improves itself, and full-text search over past sessions. |
| **Works while you sleep** | A built-in scheduler: daily briefs, nightly reports, reminders, delivered to any app. |
| **Runs anywhere** | Your laptop, a $5 VPS, Docker, SSH, or serverless sandboxes that cost next to nothing when idle. |

---

## Install

**Linux, macOS, WSL2:**

```bash
curl -fsSL https://raw.githubusercontent.com/RPxGoon/bear-agent/main/scripts/install.sh | bash
```

**Windows (PowerShell):**

```powershell
iex (irm https://raw.githubusercontent.com/RPxGoon/bear-agent/main/scripts/install.ps1)
```

The installer sets up Python, Node.js and everything else Bear Agent needs, then puts the `bear`
command on your PATH (`bear` works too). Open a new terminal afterwards so it is picked up.

## Get started

```bash
bear dashboard   # open the control panel in your browser
```

The panel opens on **Getting started**, which walks you through it:

1. **Give your bear a brain.** Open **Models**. For a free model, use the **LM Studio & local
   models** card (below). Or add a provider key under **Keys** and pick a model.
2. **Say hello.** Open **Chat** and ask for anything.
3. **Take it everywhere.** Connect a messaging app under **Channels**.
4. **Make it yours.** Pick a theme, edit your agent's personality, add skills and schedules.

### Free and private: LM Studio

1. Install [LM Studio](https://lmstudio.ai) and download a model in its **Discover** tab
   (Qwen 3 8B, Llama 3.1 8B or Gemma 3 12B are good first picks).
2. In the **Developer** tab, load the model and switch on **Start server** (port 1234).
3. In Bear Agent's panel, open **Models**, press **Detect**, choose the model and press
   **Use this model**.

Ollama, llama.cpp, Jan, vLLM and other OpenAI-compatible servers work the same way: pick them
in the **Server** list. Tool use works best with 7B+ models and a 16k+ context length.

## Commands

```bash
bear                # chat in the terminal
bear dashboard      # the browser control panel
bear webapp         # the full chat app in your browser
bear model          # choose a provider and model
bear setup          # the setup wizard
bear gateway        # run the messaging gateway (Telegram, Discord, ...)
bear tools          # choose which tools are enabled
bear config set     # change a setting
bear update         # update to the newest version
bear doctor         # diagnose problems
```

Settings live in `~/.bear/config.yaml`; API keys and tokens stay on your machine in
`~/.bear/.env`.

## Personalize

- **Themes:** in the panel, the palette button at the bottom of the sidebar, or the theme gallery
  on the Getting started page.
- **Personality:** each profile has a `SOUL.md` describing how your agent talks and what it
  cares about. Edit it, or type `/personality` in chat.
- **Profiles:** run several agents side by side, each with its own model, memory and skills
  (**Profiles** in the panel).
- **Skills and plugins:** browse and install them from the panel, or write your own
  ([skills guide](website/docs/user-guide/features/skills.md)).

## Documentation

The full documentation lives in [`website/docs`](website/docs):
[installation](website/docs/getting-started/installation.md),
[configuring models](website/docs/user-guide/configuring-models.md),
[messaging apps](website/docs/user-guide/messaging/index.md),
[configuration](website/docs/user-guide/configuration.md),
[CLI commands](website/docs/reference/cli-commands.md).

## Community

- 💬 [Join the Discord](https://discord.gg/WQxUfj9X5x) for help setting up, sharing skills and
  themes, and news.
- 🐛 [Report an issue](https://github.com/RPxGoon/bear-agent/issues)

## License

MIT, see [LICENSE](LICENSE). Bear Agent is built on the open-source Hermes Agent project.
