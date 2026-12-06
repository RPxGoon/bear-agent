import { useLayoutEffect } from "react";
import { Link } from "react-router";
import { BookOpen, ExternalLink, Rocket } from "lucide-react";
import { useI18n } from "@/i18n";
import { usePageHeader } from "@/contexts/usePageHeader";
import { PluginSlot } from "@/plugins";

/** The docs ship in the repository (`website/docs`); GitHub renders the markdown. */
const DOCS_ROOT = "https://github.com/RPxGoon/bear-agent/tree/main/website/docs";
const doc = (path: string) => `https://github.com/RPxGoon/bear-agent/blob/main/website/docs/${path}`;

const SECTIONS: { title: string; links: [string, string][] }[] = [
  {
    title: "Getting started",
    links: [
      ["Installation", "getting-started/installation.md"],
      ["Quickstart", "getting-started/quickstart.md"],
      ["Updating", "getting-started/updating.md"],
      ["Platform support", "getting-started/platform-support.md"],
    ],
  },
  {
    title: "Models",
    links: [
      ["Configuring models", "user-guide/configuring-models.md"],
      ["Local models (LM Studio, Ollama, llama.cpp)", "user-guide/local-models.md"],
      ["Fallback providers", "user-guide/features/fallback-providers.md"],
      ["Model catalog", "reference/model-catalog.md"],
    ],
  },
  {
    title: "Using your agent",
    links: [
      ["The terminal (CLI)", "user-guide/cli.md"],
      ["Sessions", "user-guide/sessions.md"],
      ["Memory", "user-guide/features/memory.md"],
      ["Personality", "user-guide/features/personality.md"],
      ["Profiles", "user-guide/profiles.md"],
    ],
  },
  {
    title: "Messaging apps",
    links: [
      ["Overview", "user-guide/messaging/index.md"],
      ["Discord", "user-guide/messaging/discord.md"],
      ["Telegram", "user-guide/messaging/telegram.md"],
    ],
  },
  {
    title: "Skills, tools & automation",
    links: [
      ["Skills", "user-guide/features/skills.md"],
      ["Tools", "user-guide/features/tools.md"],
      ["MCP servers", "user-guide/features/mcp.md"],
      ["Plugins", "user-guide/features/plugins.md"],
      ["Scheduled jobs (cron)", "user-guide/features/cron.md"],
    ],
  },
  {
    title: "Reference",
    links: [
      ["Configuration", "user-guide/configuration.md"],
      ["CLI commands", "reference/cli-commands.md"],
      ["Slash commands", "reference/slash-commands.md"],
      ["Control panel & themes", "user-guide/features/web-dashboard.md"],
      ["Security", "user-guide/security.md"],
      ["FAQ", "reference/faq.md"],
    ],
  },
];

export default function DocsPage() {
  const { t } = useI18n();
  const { setEnd } = usePageHeader();

  useLayoutEffect(() => {
    setEnd(
      <a href={DOCS_ROOT} target="_blank" rel="noopener noreferrer" className="bear-guide-cta !mt-0 !pt-0">
        <ExternalLink className="size-3.5" />
        {t.app.openDocumentation}
      </a>,
    );
    return () => {
      setEnd(null);
    };
  }, [setEnd, t]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PluginSlot name="docs:top" />
      <Link to="/guide" className="bear-guide-card bear-guide-card-row">
        <Rocket className="h-5 w-5 shrink-0 text-[var(--bear-honey)]" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">New to Bear Agent?</span>
          <span className="block text-sm text-muted-foreground">
            Start with the Getting started guide: set up a model, chat, connect apps and pick a theme.
          </span>
        </span>
      </Link>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((section) => (
          <section key={section.title} className="bear-guide-card">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
              <BookOpen className="h-4 w-4 text-[var(--bear-honey)]" />
              {section.title}
            </h2>
            <ul className="grid gap-1.5 text-sm">
              {section.links.map(([label, path]) => (
                <li key={path}>
                  <a href={doc(path)} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <PluginSlot name="docs:bottom" />
    </div>
  );
}
