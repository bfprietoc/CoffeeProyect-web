import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom no implementa matchMedia: stub global (matches: false por defecto).
// Los tests que necesiten reduced-motion lo sobreescriben con vi.spyOn.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

// Sin `globals: true` en Vitest, RTL no detecta el framework y no limpia solo.
afterEach(() => {
  cleanup();
});
