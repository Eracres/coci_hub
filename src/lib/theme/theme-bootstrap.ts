// Trusted static script. Executes before body paint; no user-controlled HTML.
export const themeBootstrap = `(() => {
  const key = "cocihub-theme";
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const valid = value => value === "light" || value === "dark" || value === "system";
  const read = () => {
    try { return window.localStorage.getItem(key); } catch { return null; }
  };
  const apply = value => {
    const preference = valid(value) ? value : "system";
    root.dataset.themePreference = preference;
    root.dataset.theme = preference === "system" ? (media.matches ? "dark" : "light") : preference;
  };
  apply(read());
  media.addEventListener("change", () => {
    if (root.dataset.themePreference === "system") apply("system");
  });
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) apply(read());
  });
  window.addEventListener("cocihub:theme-select", event => {
    if (!valid(event.detail)) return;
    apply(event.detail);
    try { window.localStorage.setItem(key, event.detail); } catch { /* session-only fallback */ }
  });
})();`;
