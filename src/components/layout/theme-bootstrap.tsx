"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { installThemeRuntime } from "@/lib/theme/theme-bootstrap";

const subscribe = () => () => undefined;
const getClientSnapshot = () => false;
const getServerSnapshot = () => true;

/**
 * Preserve the early script in server HTML and matching hydration markup.
 * The root passes the server-produced source so separate bundles cannot
 * cause an inline-script text mismatch during hydration.
 * A fresh client render (e.g. recovery from a dynamic 404) must not create
 * a React script element: scripts inserted this way do not execute.
 */
export function ThemeBootstrap({ source }: { source: string }) {
  const serverMarkup = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  useLayoutEffect(() => {
    installThemeRuntime();
  }, []);

  if (!serverMarkup) return null;

  return (
    <script
      id="cocihub-theme-bootstrap"
      dangerouslySetInnerHTML={{ __html: source }}
    />
  );
}
