/**
 * When the welcome screen greets someone: on opening the panel at its home address, once per
 * browser session, unless they switched "Show this when the panel opens" off. Storage can throw
 * (private windows, blocked storage); the greeting then simply shows, and the choice is not kept.
 */

const STARTUP_KEY = "bear.welcome.startup";
const SEEN_KEY = "bear.welcome.seen";
const OPEN_EVENT = "bear:open-welcome";
const ENTRY_PATHS = new Set(["/", "/sessions"]);

function read(store: () => Storage, key: string): string | null {
  try {
    return store().getItem(key);
  } catch {
    return null;
  }
}

function write(store: () => Storage, key: string, value: string): void {
  try {
    store().setItem(key, value);
  } catch {
    // Not kept: the screen shows again next time, which is the safe side.
  }
}

export function showsAtStartup(): boolean {
  return read(() => window.localStorage, STARTUP_KEY) !== "off";
}

export function setShowsAtStartup(on: boolean): void {
  write(() => window.localStorage, STARTUP_KEY, on ? "on" : "off");
}

/** True on a fresh open of the panel's home, in a top-level window, when the greeting is on. */
export function shouldGreet(pathname: string): boolean {
  const path = pathname.replace(/\/$/, "") || "/";
  return (
    ENTRY_PATHS.has(path) &&
    window.self === window.top &&
    showsAtStartup() &&
    read(() => window.sessionStorage, SEEN_KEY) === null
  );
}

export function markGreeted(): void {
  write(() => window.sessionStorage, SEEN_KEY, "1");
}

/** Show the welcome screen again (the Getting started page offers this). */
export function openWelcome(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenWelcome(listener: () => void): () => void {
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}
