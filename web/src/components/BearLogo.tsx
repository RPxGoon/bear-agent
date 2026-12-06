import { useId } from "react";
import { cn } from "@/lib/utils";

/** The Bear Agent mark: a honey bear on its umber tile (same drawing as public/bear-mark.svg). */
export function BearLogo({ className }: { className?: string }) {
  // Unique per instance: a gradient defined inside a hidden copy (the mobile header) would
  // otherwise blank every other copy that references the same id.
  const uid = useId();
  const tile = `bear-tile-${uid}`;
  const fur = `bear-fur-${uid}`;
  return (
    <svg
      aria-hidden
      className={cn("h-8 w-8 shrink-0", className)}
      fill="none"
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={tile} x1="0" x2="64" y1="0" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2a1c12" />
          <stop offset="1" stopColor="#120c08" />
        </linearGradient>
        <linearGradient id={fur} x1="14" x2="50" y1="8" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffc861" />
          <stop offset="1" stopColor="#f08a24" />
        </linearGradient>
      </defs>
      <rect fill={`url(#${tile})`} height="64" rx="15" width="64" />
      <g transform="translate(6.4 6.4) scale(.8)">
        <circle cx="16" cy="16" fill={`url(#${fur})`} r="9" />
        <circle cx="48" cy="16" fill={`url(#${fur})`} r="9" />
        <circle cx="16" cy="16" fill="#7a3d0f" r="3.6" />
        <circle cx="48" cy="16" fill="#7a3d0f" r="3.6" />
        <path
          d="M32 14c13.3 0 23 9.4 23 22.4C55 49.8 44.6 58 32 58S9 49.8 9 36.4C9 23.4 18.7 14 32 14Z"
          fill={`url(#${fur})`}
        />
        <ellipse cx="32" cy="44.5" fill="#ffe3b0" rx="9.5" ry="7.5" />
        <circle cx="24" cy="33" fill="#1d120a" r="2.8" />
        <circle cx="40" cy="33" fill="#1d120a" r="2.8" />
        <path
          d="M28.6 41.6c0-1.3 1.5-2.1 3.4-2.1s3.4.8 3.4 2.1c0 1.5-1.6 2.9-3.4 2.9s-3.4-1.4-3.4-2.9Z"
          fill="#1d120a"
        />
      </g>
    </svg>
  );
}

/** Logo + "Bear Agent" wordmark for the shell header. */
export function BearWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BearLogo />
      <span className="bear-wordmark text-[1.05rem] leading-none text-midground">
        Bear <span className="bear-wordmark-accent">Agent</span>
      </span>
    </span>
  );
}
