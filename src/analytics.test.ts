import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Store = Map<string, string>;

function stubBrowser(
  initial: Record<string, string>,
  href: string,
  broken = false,
) {
  const store: Store = new Map(Object.entries(initial));
  const replaceState = vi.fn();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => {
      if (broken) throw new Error("denied");
      return store.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (broken) throw new Error("denied");
      store.set(k, v);
    },
    removeItem: (k: string) => {
      if (broken) throw new Error("denied");
      store.delete(k);
    },
  });
  vi.stubGlobal("location", { href });
  vi.stubGlobal("history", { state: null, replaceState });
  return { store, replaceState };
}

const view = {
  type: "pageview",
  url: "https://open-svgify.vercel.app/",
} as const;

describe("analytics opt-out", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("sends the event when the flag is absent", async () => {
    stubBrowser({}, "https://x.test/");
    const { beforeSend } = await import("./analytics");
    expect(beforeSend(view)).toBe(view);
  });

  it("drops the event when the flag is set", async () => {
    stubBrowser({ "va-disable": "1" }, "https://x.test/");
    const { beforeSend } = await import("./analytics");
    expect(beforeSend(view)).toBeNull();
  });

  it("still sends when storage is blocked", async () => {
    stubBrowser({}, "https://x.test/", true);
    const { beforeSend } = await import("./analytics");
    expect(beforeSend(view)).toBe(view);
  });

  it("?va-disable=1 sets the flag and removes the parameter, keeping the others", async () => {
    const { store, replaceState } = stubBrowser(
      {},
      "https://x.test/p?a=1&va-disable=1#top",
    );
    const { applyOptOutParam, beforeSend } = await import("./analytics");
    applyOptOutParam();
    expect(store.get("va-disable")).toBe("1");
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(String(replaceState.mock.calls[0]?.[2])).toBe(
      "https://x.test/p?a=1#top",
    );
    expect(beforeSend(view)).toBeNull();
  });

  it("?va-disable=0 clears the flag", async () => {
    const { store } = stubBrowser(
      { "va-disable": "1" },
      "https://x.test/?va-disable=0",
    );
    const { applyOptOutParam, beforeSend } = await import("./analytics");
    applyOptOutParam();
    expect(store.has("va-disable")).toBe(false);
    expect(beforeSend(view)).toBe(view);
  });

  it("does nothing when the parameter is absent", async () => {
    const { store, replaceState } = stubBrowser({}, "https://x.test/?a=1");
    const { applyOptOutParam } = await import("./analytics");
    applyOptOutParam();
    expect(store.size).toBe(0);
    expect(replaceState).not.toHaveBeenCalled();
  });

  it("leaves the URL alone when storage is blocked", async () => {
    const { replaceState } = stubBrowser(
      {},
      "https://x.test/?va-disable=1",
      true,
    );
    const { applyOptOutParam } = await import("./analytics");
    applyOptOutParam();
    expect(replaceState).not.toHaveBeenCalled();
  });
});
