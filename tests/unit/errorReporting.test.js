// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startErrorReporting } from "../../src/lib/errorReporting.js";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("startErrorReporting", () => {
  let client;
  let loadClient;
  let idle;

  beforeEach(() => {
    client = { startSentry: vi.fn(), sendReport: vi.fn() };
    loadClient = vi.fn(async () => client);
    idle = null;
    window.requestIdleCallback = (callback) => (idle = callback);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const start = (options) =>
    startErrorReporting({ dsn: "dsn", enabled: true, loadClient, ...options });

  it("waits for the page to load and go idle before loading Sentry", async () => {
    start();
    window.dispatchEvent(new Event("load"));
    expect(loadClient).not.toHaveBeenCalled();
    idle();
    await flush();
    expect(client.startSentry).toHaveBeenCalledWith("dsn");
    expect(client.sendReport).not.toHaveBeenCalled();
  });

  it("an early error loads Sentry at once and nothing thrown meanwhile is lost", async () => {
    const { reportReactError } = start();
    const first = new Error("render");
    const second = new Error("global");
    const info = { componentStack: "at App" };
    reportReactError(first, info);
    window.dispatchEvent(
      Object.assign(new Event("error"), { error: second, message: "global" }),
    );
    window.dispatchEvent(
      Object.assign(new Event("unhandledrejection"), { reason: "nope" }),
    );
    expect(console.error).toHaveBeenCalledWith(first);
    await flush();
    expect(loadClient).toHaveBeenCalledTimes(1);
    expect(client.sendReport.mock.calls.map(([item]) => item)).toEqual([
      { kind: "react", error: first, info },
      { kind: "error", error: second, message: "global" },
      { kind: "rejection", error: "nope" },
    ]);
  });

  it("leaves global errors to Sentry's own handlers once it has started", async () => {
    const { reportReactError } = start();
    reportReactError(new Error("one"));
    await flush();
    client.sendReport.mockClear();
    window.dispatchEvent(Object.assign(new Event("error"), { error: 1 }));
    expect(client.sendReport).not.toHaveBeenCalled();
    reportReactError(new Error("two"));
    expect(client.sendReport).toHaveBeenCalledTimes(1);
  });

  it("survives Sentry failing to start", async () => {
    client.startSentry.mockImplementation(() => {
      throw new Error("unsupported browser");
    });
    const { reportReactError } = start();
    reportReactError(new Error("x"));
    await flush();
    expect(console.error).toHaveBeenCalledWith(
      "Sentry failed to start:",
      expect.any(Error),
    );
    expect(() => reportReactError(new Error("y"))).not.toThrow();
  });

  it.each([{ enabled: false }, { dsn: undefined }])(
    "never loads Sentry with %o, but still logs React errors",
    (options) => {
      const { reportReactError } = start(options);
      const error = new Error("x");
      reportReactError(error);
      expect(console.error).toHaveBeenCalledWith(error);
      expect(loadClient).not.toHaveBeenCalled();
    },
  );
});
