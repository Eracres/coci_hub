"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

type ThemePreference = "light" | "dark" | "system";

function getPreference(): ThemePreference {
  const value = document.documentElement.dataset.themePreference;
  return value === "light" || value === "dark" ? value : "system";
}

function getServerPreference(): ThemePreference {
  return "system";
}

function getEffectiveDark(): boolean {
  return document.documentElement.dataset.theme === "dark";
}

function getServerEffectiveDark(): boolean {
  return false;
}

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme-preference", "data-theme"],
  });
  return () => observer.disconnect();
}

function selectTheme(value: ThemePreference) {
  window.dispatchEvent(new CustomEvent("cocihub:theme-select", { detail: value }));
}

export function ThemeSelector() {
  const preference = useSyncExternalStore(subscribe, getPreference, getServerPreference);
  const effectiveDark = useSyncExternalStore(subscribe, getEffectiveDark, getServerEffectiveDark);

  return (
    <div role="group" aria-label="Tema de apariencia" className="cocihub-compact-theme">
      <button
        type="button"
        role="switch"
        aria-label="Modo oscuro"
        aria-checked={effectiveDark}
        title={effectiveDark ? "Activar modo claro" : "Activar modo oscuro"}
        className="cocihub-compact-toggle"
        onClick={() => selectTheme(getEffectiveDark() ? "light" : "dark")}
      >
        <span className="cocihub-compact-track" aria-hidden="true">
          <span className="cocihub-compact-thumb">
            <Sun className="cocihub-compact-sun" size={15} strokeWidth={1.75} aria-hidden="true" />
            <Moon className="cocihub-compact-moon" size={15} strokeWidth={1.75} aria-hidden="true" />
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-label="Tema del sistema"
        aria-pressed={preference === "system"}
        title="Usar tema del sistema"
        className="cocihub-compact-system"
        onClick={() => selectTheme("system")}
      >
        <Monitor size={17} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
