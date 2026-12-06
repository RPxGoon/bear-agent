// @vitest-environment jsdom
// When the welcome screen greets: a fresh open of the panel's home, once per browser session,
// never on a deep link, and never again once the user switches it off.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { markGreeted, setShowsAtStartup, shouldGreet, showsAtStartup } from "./welcome-state";

/** This Node/jsdom pairing can leave Web Storage undefined; a Map stands in for it. */
function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage());
  vi.stubGlobal("sessionStorage", memoryStorage());
});

describe("welcome greeting", () => {
  it("greets a fresh open of the panel's home", () => {
    expect(shouldGreet("/")).toBe(true);
    expect(shouldGreet("/sessions/")).toBe(true);
  });

  it("does not interrupt a deep link", () => {
    expect(shouldGreet("/chat")).toBe(false);
    expect(shouldGreet("/models")).toBe(false);
  });

  it("greets once per browser session", () => {
    markGreeted();
    expect(shouldGreet("/")).toBe(false);
  });

  it("stays off once switched off, and comes back when switched on", () => {
    setShowsAtStartup(false);
    expect(showsAtStartup()).toBe(false);
    expect(shouldGreet("/")).toBe(false);
    setShowsAtStartup(true);
    expect(shouldGreet("/")).toBe(true);
  });
});
