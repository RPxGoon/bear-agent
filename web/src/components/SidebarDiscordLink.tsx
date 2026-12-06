import { cn } from "@/lib/utils";
import { DISCORD_INVITE_URL } from "@/lib/community";
import { DiscordGlyph } from "@/components/DiscordGlyph";

/** "Join the Discord" at the foot of the sidebar; icon-only when the sidebar is collapsed. */
export function SidebarDiscordLink({ collapsed }: { collapsed: boolean }) {
  return (
    <a
      href={DISCORD_INVITE_URL}
      target="_blank"
      rel="noreferrer"
      title="Join the Bear Agent Discord"
      className={cn("bear-discord-link mx-3 mb-2", collapsed && "lg:mx-auto lg:px-2")}
    >
      <DiscordGlyph className="h-4 w-4 shrink-0" />
      <span className={cn(collapsed && "lg:hidden")}>Join the Discord</span>
    </a>
  );
}
