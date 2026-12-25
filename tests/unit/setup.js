import { afterAll, afterEach } from "vitest";

// Node 25+ has its own localStorage/sessionStorage globals (localStorage is
// undefined unless --localstorage-file is set). Vitest's happy-dom environment
// won't replace a global that already exists, so DOM tests got Node's storage
// instead of the window's. Point both at happy-dom's for the file's duration.
if (typeof document !== "undefined") {
  // Only DOM tests need this. Loading it for every file took a quarter of the run.
  const { cleanup } = await import("@testing-library/react");
  afterEach(() => {
    cleanup();
  });

  const { PropertySymbol } = await import("happy-dom");
  const domWindow = document[PropertySymbol.window];
  if (domWindow) {
    const originals = new Map();
    for (const key of ["localStorage", "sessionStorage"]) {
      originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, {
        value: domWindow[key],
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
    afterAll(() => {
      for (const [key, descriptor] of originals) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else delete globalThis[key];
      }
    });
  }
}
