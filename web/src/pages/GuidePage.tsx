import type { ComponentType, ReactNode } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  Brain,
  Check,
  Clock,
  Cpu,
  KeyRound,
  MessageCircle,
  Package,
  Palette,
  Radio,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import { BearLogo } from "@/components/BearLogo";
import { FreePrivateTag } from "@/components/LocalModelCard";
import { DiscordGlyph } from "@/components/DiscordGlyph";
import { DISCORD_INVITE_URL } from "@/lib/community";
import { openWelcome } from "@/lib/welcome-state";
import { BUILTIN_THEMES, useTheme } from "@/themes";

type Icon = ComponentType<{ className?: string }>;

interface Step {
  icon: Icon;
  title: string;
  body: ReactNode;
  to: string;
  cta: string;
}

const QUICK_START: Step[] = [
  {
    icon: Cpu,
    title: "Give your bear a brain",
    body: (
      <>
        Pick the AI model Bear Agent thinks with. Run one free on your own computer with LM Studio,
        or paste a key from a provider such as OpenRouter, OpenAI or Anthropic.
      </>
    ),
    to: "/models",
    cta: "Choose a model",
  },
  {
    icon: MessageCircle,
    title: "Say hello",
    body: (
      <>
        Open <strong>Chat</strong> and ask for anything: research, code, files, the web. Every
        conversation is saved under <strong>Sessions</strong> so you can pick it back up.
      </>
    ),
    to: "/chat",
    cta: "Open chat",
  },
  {
    icon: Radio,
    title: "Take it everywhere",
    body: (
      <>
        Connect Telegram, Discord, Slack, WhatsApp, Signal and more under <strong>Channels</strong>,
        then message your agent from your phone.
      </>
    ),
    to: "/channels",
    cta: "Connect a channel",
  },
  {
    icon: Package,
    title: "Teach it new tricks",
    body: (
      <>
        Add <strong>Skills</strong> and <strong>Plugins</strong> to grow what it can do, and set up
        <strong> Cron</strong> jobs so it works on a schedule while you sleep.
      </>
    ),
    to: "/skills",
    cta: "Browse skills",
  },
];

const LM_STUDIO_STEPS = [
  <>
    Download <strong>LM Studio</strong> from{" "}
    <a href="https://lmstudio.ai" target="_blank" rel="noreferrer">
      lmstudio.ai
    </a>{" "}
    and install it. It runs on Windows, macOS and Linux.
  </>,
  <>
    In the <strong>Discover</strong> tab, download a model. Good first picks: Qwen 3 (8B), Llama 3.1
    (8B) or Gemma 3 (12B). Smaller models are faster; bigger ones are smarter but need more memory.
  </>,
  <>
    Go to the <strong>Developer</strong> tab, load the model and switch on{" "}
    <strong>Start server</strong>. It listens on <code>http://127.0.0.1:1234</code>.
  </>,
  <>
    Back here, open <Link to="/models">Models</Link>, press <strong>Detect</strong> in the LM Studio
    card, choose your model and press <strong>Use this model</strong>. Done: no API key, no bill,
    and nothing leaves your machine.
  </>,
];

const PERSONALIZE: { icon: Icon; title: string; body: ReactNode; to?: string }[] = [
  {
    icon: Users,
    title: "Personality & profiles",
    body: (
      <>
        Each profile is its own agent with its own model, memory, skills and personality. Edit a
        profile&apos;s <code>SOUL.md</code> to change how it talks and what it cares about, or type{" "}
        <code>/personality</code> in chat.
      </>
    ),
    to: "/profiles",
  },
  {
    icon: Brain,
    title: "Settings",
    body: (
      <>
        Everything in <code>config.yaml</code> is editable under <strong>Config</strong>: memory,
        tools, approvals for risky commands, voice, display and more.
      </>
    ),
    to: "/config",
  },
  {
    icon: KeyRound,
    title: "Keys",
    body: (
      <>
        API keys and bot tokens live in <strong>Keys</strong>. They are stored only on your machine,
        in your <code>.env</code> file.
      </>
    ),
    to: "/env",
  },
  {
    icon: Clock,
    title: "Schedules",
    body: <>Morning briefs, reminders, nightly reports: describe the job and when it should run.</>,
    to: "/cron",
  },
];

const COMMANDS: [string, string][] = [
  ["bear", "Chat with your agent in the terminal"],
  ["bear dashboard", "Open this control panel"],
  ["bear webapp", "Open the full chat app in your browser"],
  ["bear model", "Pick a provider and model"],
  ["bear gateway", "Run the messaging gateway (Telegram, Discord, …)"],
  ["bear update", "Update Bear Agent to the newest version"],
];

function Section({
  title,
  icon: SectionIcon,
  aside,
  children,
}: {
  title: string;
  icon: Icon;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bear-guide-section">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <SectionIcon className="h-5 w-5 text-[var(--bear-honey)]" />
        <h2 className="text-lg font-semibold">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

function ThemeGallery() {
  const { availableThemes, setTheme, themeName } = useTheme();
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {availableThemes.map((entry) => {
        const def = BUILTIN_THEMES[entry.name] ?? entry.definition;
        const [bg, fg, accent] = def?.swatchColors ?? [
          def?.palette.background.hex ?? "#111",
          def?.palette.midground.hex ?? "#eee",
          def?.palette.midground.hex ?? "#eee",
        ];
        const active = entry.name === themeName;
        return (
          <button
            key={entry.name}
            type="button"
            onClick={() => setTheme(entry.name)}
            aria-pressed={active}
            className="bear-theme-tile"
            data-active={active || undefined}
          >
            <span className="bear-theme-preview" style={{ background: bg, color: fg }}>
              <span className="bear-theme-preview-bar" style={{ background: accent }} />
              <span className="bear-theme-preview-line" style={{ background: fg }} />
              <span className="bear-theme-preview-line short" style={{ background: fg }} />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {entry.label}
                {active && <Check className="h-3.5 w-3.5 text-[var(--bear-honey)]" />}
              </span>
              {entry.description && (
                <span className="mt-0.5 block text-xs text-muted-foreground">{entry.description}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function DiscordCard({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href={DISCORD_INVITE_URL}
      target="_blank"
      rel="noreferrer"
      className={compact ? "bear-discord-link" : "bear-discord-card"}
    >
      <DiscordGlyph className={compact ? "h-4 w-4" : "h-8 w-8"} />
      {compact ? (
        <span>Join the Discord</span>
      ) : (
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">Join the Bear Agent Discord</span>
          <span className="block text-sm opacity-85">
            Get help setting up, share skills and themes, and hear about new features first.
          </span>
        </span>
      )}
      {!compact && <ArrowRight className="h-5 w-5 shrink-0" />}
    </a>
  );
}

export default function GuidePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
      <div className="bear-guide-hero">
        <BearLogo className="h-14 w-14 shrink-0" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-3xl">Welcome to Bear Agent</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Your own AI agent: it chats, codes, browses, remembers, runs on a schedule and answers
            you on every messaging app. Four steps and you&apos;re up and running.
          </p>
          <button type="button" onClick={openWelcome} className="bear-guide-cta">
            <Sparkles className="h-3.5 w-3.5" /> Replay the welcome screen
          </button>
        </div>
      </div>

      <Section title="Quick start" icon={Sparkles}>
        <ol className="grid gap-4 md:grid-cols-2">
          {QUICK_START.map((step, i) => (
            <li key={step.title} className="bear-guide-card">
              <div className="flex items-center gap-3">
                <span className="bear-step-num">{i + 1}</span>
                <step.icon className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-base font-semibold">{step.title}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              <Link to={step.to} className="bear-guide-cta">
                {step.cta} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Run it free with LM Studio" icon={Cpu} aside={<FreePrivateTag />}>
        <div className="bear-guide-card">
          <p className="mb-4 text-sm text-muted-foreground">
            Don&apos;t want to pay for API keys? Run an open model on your own computer. Bear Agent
            talks to it like any other provider, and your chats stay on your machine. Ollama,
            llama.cpp, Jan and vLLM work the same way: pick them in the server list on the Models
            page.
          </p>
          <ol className="bear-steps">
            {LM_STUDIO_STEPS.map((step, i) => (
              <li key={i}>
                <span className="bear-step-num">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-muted-foreground">
            Tip: tool use works best with models of 7B parameters or more and a context length of
            16k tokens or higher (set it when you load the model in LM Studio).
          </p>
        </div>
      </Section>

      <Section title="Make it yours" icon={Palette}>
        <p className="mb-4 text-sm text-muted-foreground">
          Pick a look. Themes apply instantly and are remembered; change the font on its own from the
          palette button at the bottom of the sidebar.
        </p>
        <ThemeGallery />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {PERSONALIZE.map((item) => (
            <div key={item.title} className="bear-guide-card">
              <div className="flex items-center gap-2">
                <item.icon className="h-4 w-4 text-[var(--bear-honey)]" />
                <h3 className="text-base font-semibold">{item.title}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              {item.to && (
                <Link to={item.to} className="bear-guide-cta">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </Section>

      <Section title="From the terminal" icon={Terminal}>
        <div className="bear-guide-card">
          <p className="mb-3 text-sm text-muted-foreground">
            Prefer the keyboard? These work in any terminal (<code>hermes</code> works too).
          </p>
          <dl className="grid gap-2 sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-x-6">
            {COMMANDS.map(([cmd, what]) => (
              <div key={cmd} className="contents">
                <dt>
                  <code className="bear-kbd">{cmd}</code>
                </dt>
                <dd className="mb-2 text-sm text-muted-foreground sm:mb-0">{what}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <Section title="Need a hand?" icon={MessageCircle}>
        <DiscordCard />
      </Section>
    </div>
  );
}
