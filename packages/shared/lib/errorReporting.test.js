import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./supabase", () => ({
  supabase: { functions: { invoke: vi.fn(() => Promise.resolve({ data: null, error: null })) } },
}));

let mod;
let supabase;
let listeners;
let addListenerSpy;

beforeEach(async () => {
  listeners = {};
  addListenerSpy = vi.spyOn(window, "addEventListener").mockImplementation((type, handler) => {
    listeners[type] = handler;
  });
  vi.resetModules();
  mod = await import("./errorReporting");
  ({ supabase } = await import("./supabase"));
  supabase.functions.invoke.mockClear();
});

afterEach(() => addListenerSpy.mockRestore());

function sentInputs() {
  return supabase.functions.invoke.mock.calls.map(([, opts]) => opts.body.input);
}

describe("reportError", () => {
  it("sends nothing before the app is installed", () => {
    mod.reportError(new Error("boom"));
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });

  it("sends the app, message, stack and path only", () => {
    mod.installErrorReporting("pos");
    const error = new Error("boom");
    mod.reportError(error, "react");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("app-errors", {
      body: {
        action: "report",
        input: {
          app: "pos",
          source: "react",
          message: "boom",
          stack: error.stack,
          path: window.location.pathname,
        },
      },
    });
  });

  it("sends the same error only once per page", () => {
    mod.installErrorReporting("admin");
    const error = new Error("sama");
    mod.reportError(error);
    mod.reportError(error);
    expect(supabase.functions.invoke).toHaveBeenCalledTimes(1);
  });

  it("stops after ten different errors", () => {
    mod.installErrorReporting("finance");
    for (let i = 0; i < 15; i++) mod.reportError(`error ${i}`);
    expect(supabase.functions.invoke).toHaveBeenCalledTimes(10);
  });

  it("ignores noise from the browser", () => {
    mod.installErrorReporting("catalog");
    mod.reportError("ResizeObserver loop completed with undelivered notifications.");
    mod.reportError("Script error.");
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });

  it("never throws when sending fails", () => {
    mod.installErrorReporting("studio");
    supabase.functions.invoke.mockImplementationOnce(() => {
      throw new Error("offline");
    });
    expect(() => mod.reportError(new Error("x"))).not.toThrow();
  });

  it("describes values that are not errors", () => {
    mod.installErrorReporting("studio");
    mod.reportError({ weird: true });
    expect(sentInputs()[0]).toMatchObject({ message: "Error tanpa pesan", stack: null });
  });
});

describe("installErrorReporting", () => {
  it("reports uncaught errors and rejected promises from the window", () => {
    mod.installErrorReporting("pos");
    listeners.error({ error: new Error("kacau"), message: "kacau" });
    listeners.unhandledrejection({ reason: new Error("janji gagal") });
    expect(sentInputs().map((i) => [i.source, i.message])).toEqual([
      ["error", "kacau"],
      ["unhandledrejection", "janji gagal"],
    ]);
  });
});

describe("reactRootErrorOptions", () => {
  it("reports errors React catches or misses", () => {
    mod.installErrorReporting("studio");
    mod.reactRootErrorOptions.onUncaughtError(new Error("render gagal"));
    mod.reactRootErrorOptions.onCaughtError(new Error("boundary"));
    expect(sentInputs().map((i) => i.message)).toEqual(["render gagal", "boundary"]);
  });
});
