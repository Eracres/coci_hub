import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Completar perfil",
  robots: { index: false, follow: false, noarchive: true, noimageindex: true, nosnippet: true },
};

export default function CompleteProfileLayout({ children }: { children: ReactNode }) {
  return children;
}
