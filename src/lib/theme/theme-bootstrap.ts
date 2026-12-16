type ThemePreference = "light" | "dark" | "system";

// Keep this function self-contained: the same trusted implementation is
// serialized into the early HTML and called directly after a client mount.
export function installThemeRuntime() {
  const runtimeWindow = window as Window & {
    __cocihubThemeRefresh?: () => void;
  };

  if (typeof runtimeWindow.__cocihubThemeRefresh === "function") {
    runtimeWindow.__cocihubThemeRefresh();
    return;
  }

  const key = "cocihub-theme";
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  let preference: ThemePreference = "system";

  const valid = (value: unknown): value is ThemePreference =>
    value === "light" || value === "dark" || value === "system";

  const read = () => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const apply = (value: unknown) => {
    preference = valid(value) ? value : "system";
    // Resolve the current root each time: an error recovery can replace it.
    const root = document.documentElement;
    root.dataset.themePreference = preference;
    root.dataset.theme =
      preference === "system"
        ? (media.matches ? "dark" : "light")
        : preference;
  };

  apply(read());

  media.addEventListener("change", () => {
    if (preference === "system") apply("system");
  });

  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) apply(read());
  });

  window.addEventListener("cocihub:theme-select", event => {
    const value = (event as CustomEvent<unknown>).detail;
    if (!valid(value)) return;
    apply(value);
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Preserve the selected preference in memory for this document.
    }
  });

  // One listener set per document. Reapply the in-memory preference to the
  // current root on hydration, Strict Mode remounts and client recovery.
  runtimeWindow.__cocihubThemeRefresh = () => apply(preference);
}

// This contains only the implementation above, never user-controlled input.
export const themeBootstrap = `(${installThemeRuntime.toString()})();`;
