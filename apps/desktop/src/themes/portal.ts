import { EMOJI_FALLBACK, THAI_SANS_FALLBACK } from './font-stacks'
import type { DesktopTheme } from './types'

// Portal /ds primitives and Figma Brand rev, adapted to readable desktop pairs.
// Dark mode's primary is the lighter blue that reads as text on the navy canvas.
export const portalTheme: DesktopTheme = {
  name: 'portal',
  label: 'Bear',
  description: 'Honey on warm umber — the Bear Agent house style',
  colors: {
    background: '#f7f3ee',
    foreground: '#1d1712',
    card: '#fffdfa',
    cardForeground: '#1d1712',
    muted: '#ede6dd',
    mutedForeground: '#6b5f53',
    popover: '#fffdfa',
    popoverForeground: '#1d1712',
    primary: '#9a5800',
    primaryForeground: '#fffaf2',
    secondary: '#ebe3d8',
    secondaryForeground: '#3a2f25',
    accent: '#efe5d6',
    accentForeground: '#1d1712',
    border: '#e2d8cb',
    input: '#cfc2b2',
    ring: '#d98a14',
    destructive: '#b3293d',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#f1ebe3',
    sidebarBorder: '#e2d8cb',
    userBubble: '#f3e6d2',
    userBubbleBorder: '#ead8bd'
  },
  darkColors: {
    background: '#0f0b08',
    foreground: '#f5efe8',
    card: '#1a140f',
    cardForeground: '#f2f2f2',
    muted: '#221a13',
    mutedForeground: '#b3a596',
    popover: '#17110c',
    popoverForeground: '#f5efe8',
    primary: '#ffb84a',
    primaryForeground: '#1a120b',
    secondary: '#241b14',
    secondaryForeground: '#f5efe8',
    accent: '#2a2017',
    accentForeground: '#f5efe8',
    border: '#2e241b',
    input: '#3d3025',
    ring: '#ffb84a',
    destructive: '#f0949e',
    destructiveForeground: '#0e0e10',
    sidebarBackground: '#0c0906',
    sidebarBorder: '#1f1812',
    userBubble: '#2a1e13',
    userBubbleBorder: '#3a2a1a'
  },
  typography: {
    fontSans: `"Mona Sans", ${THAI_SANS_FALLBACK}, system-ui, sans-serif, ${EMOJI_FALLBACK}`,
    fontUrl: '',
    lineHeight: '1.5',
    letterSpacing: '0'
  },
  // Palette surfaces only; brand marks and the flat-overlay look belong to the redesigned shell
  // (app/redesign/tokens/color.css), so they follow the shell rather than this skin.
  // `--portal-skin-window` is the redesigned shell's window canvas (rails and band): dark is the pages'
  // and Variation 1's navy #0a0a1a (895/856, 147:7470), light Brand rev's #ededed. The panels are
  // derived from it and from the background above (#07071a, the stage). Nothing outside the
  // redesign reads it.
  customCSS: `
    :root {
      --ui-bg-chrome: var(--theme-background-seed);
      --ui-bg-elevated: var(--theme-elevated-seed);
      --portal-skin-window: #ededed;
    }
    :root.dark {
      --portal-skin-window: #0a0a1a;
    }
  `
}
