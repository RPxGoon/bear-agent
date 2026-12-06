import { useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { ArrowRight, BookOpen, Cpu, MessageCircle, Palette, X } from "lucide-react";
import { BearLogo } from "@/components/BearLogo";
import { DiscordGlyph } from "@/components/DiscordGlyph";
import { FreePrivateTag } from "@/components/LocalModelCard";
import { WelcomeBackdrop } from "@/components/welcome/WelcomeBackdrop";
import { DISCORD_INVITE_URL } from "@/lib/community";
import { isDashboardEmbeddedChatEnabled } from "@/lib/dashboard-flags";
import {
  markGreeted,
  onOpenWelcome,
  setShowsAtStartup,
  shouldGreet,
  showsAtStartup,
} from "@/lib/welcome-state";

const EXIT_MS = 420;

interface Step {
  icon: ComponentType<{ className?: string }>;
  title: string;
  body: ReactNode;
  cta: string;
  to: string;
  tag?: ReactNode;
}

function steps(chatPath: string): Step[] {
  return [
    {
      icon: Cpu,
      title: "Pick a brain",
      body: "Choose the AI model your bear thinks with. Run one on your own computer with LM Studio, or add a key from OpenRouter, OpenAI, Anthropic and more.",
      cta: "Choose a model",
      to: "/models",
      tag: <FreePrivateTag />,
    },
    {
      icon: MessageCircle,
      title: "Say hello",
      body: "Ask for anything: research, code, files, the web. Every chat is saved, so you can pick it back up any time.",
      cta: "Start chatting",
      to: chatPath,
    },
    {
      icon: Palette,
      title: "Make it yours",
      body: "Pick a theme, give it a personality, connect Telegram or Discord, and teach it new skills.",
      cta: "See how",
      to: "/guide",
    },
  ];
}

const stagger = (i: number) => ({ "--bear-i": i }) as CSSProperties;

/** Full-screen greeting shown when the panel opens; see `lib/welcome-state` for when. */
export function WelcomeScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(() => shouldGreet(location.pathname));
  const [leaving, setLeaving] = useState(false);
  const [startup, setStartup] = useState(showsAtStartup);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const chatPath = isDashboardEmbeddedChatEnabled() ? "/chat" : "/sessions";

  useEffect(
    () =>
      onOpenWelcome(() => {
        setLeaving(false);
        setOpen(true);
      }),
    [],
  );

  useEffect(() => {
    if (!open) return;
    markGreeted();
    primaryRef.current?.focus({ preventScroll: true });
  }, [open]);

  const close = useCallback(
    (to?: string) => {
      if (to) void navigate(to);
      setLeaving(true);
      window.setTimeout(() => {
        setOpen(false);
        setLeaving(false);
      }, EXIT_MS);
    },
    [navigate],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  const toggleStartup = () => {
    setShowsAtStartup(!startup);
    setStartup(!startup);
  };

  return (
    <div
      className="bear-welcome"
      data-leaving={leaving || undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bear-welcome-title"
    >
      <WelcomeBackdrop />

      <button
        type="button"
        className="bear-welcome-close"
        onClick={() => close()}
        aria-label="Close the welcome screen"
      >
        <X className="h-4 w-4" />
      </button>

      <main className="bear-welcome-body">
        <header className="bear-welcome-hero">
          <div className="bear-welcome-mark bear-welcome-rise" style={stagger(0)}>
            <span className="bear-welcome-halo" />
            <BearLogo className="h-20 w-20" />
          </div>
          <p className="bear-welcome-eyebrow bear-welcome-rise" style={stagger(1)}>
            Welcome to Bear Agent
          </p>
          <h1
            id="bear-welcome-title"
            className="bear-welcome-title bear-welcome-rise"
            style={stagger(2)}
          >
            Meet your own <span className="bear-welcome-gradient">AI agent</span>.
          </h1>
          <p className="bear-welcome-lede bear-welcome-rise" style={stagger(3)}>
            It chats, codes, browses the web, remembers what matters to you and works on a schedule,
            right here or from your favourite messaging app. Getting set up takes about two minutes.
          </p>
          <div className="bear-welcome-actions bear-welcome-rise" style={stagger(4)}>
            <button
              ref={primaryRef}
              type="button"
              className="bear-welcome-primary"
              onClick={() => close("/guide")}
            >
              Get started <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="bear-welcome-secondary"
              onClick={() => close(chatPath)}
            >
              <MessageCircle className="h-4 w-4" /> Jump into chat
            </button>
            <button type="button" className="bear-welcome-ghost" onClick={() => close("/docs")}>
              <BookOpen className="h-4 w-4" /> Read the docs
            </button>
          </div>
        </header>

        <ol className="bear-welcome-steps">
          {steps(chatPath).map((step, i) => (
            <li
              key={step.title}
              className="bear-welcome-step bear-welcome-rise"
              style={stagger(5 + i)}
            >
              <div className="bear-welcome-step-head">
                <span className="bear-welcome-step-num">{i + 1}</span>
                <step.icon className="h-4 w-4 opacity-70" />
                <h2>{step.title}</h2>
              </div>
              {step.tag && <div className="mt-2">{step.tag}</div>}
              <p>{step.body}</p>
              <button
                type="button"
                className="bear-welcome-step-cta"
                onClick={() => close(step.to)}
              >
                {step.cta} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ol>

        <footer className="bear-welcome-foot bear-welcome-rise" style={stagger(8)}>
          <p>
            Not sure where to look? The{" "}
            <button type="button" onClick={() => close("/guide")}>
              Getting started
            </button>{" "}
            page walks you through everything, the{" "}
            <button type="button" onClick={() => close("/docs")}>
              docs
            </button>{" "}
            cover the rest, and people in the Discord are happy to help.
          </p>
          <div className="bear-welcome-foot-row">
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noreferrer"
              className="bear-discord-link"
            >
              <DiscordGlyph className="h-4 w-4 shrink-0" />
              Join the Discord
            </a>
            <label className="bear-welcome-toggle">
              <input type="checkbox" checked={startup} onChange={toggleStartup} />
              <span className="bear-welcome-switch" aria-hidden />
              Show this when the panel opens
            </label>
            <button type="button" className="bear-welcome-skip" onClick={() => close()}>
              Skip to the panel
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
