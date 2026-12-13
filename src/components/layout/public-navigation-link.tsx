"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function PublicNavigationLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  const exact = pathname === href;
  const active = exact || (href !== "/" && Boolean(pathname?.startsWith(`${href}/`)));

  return (
    <Link
      href={href}
      aria-current={exact ? "page" : active ? "location" : undefined}
      className="cocihub-public-nav-link"
    >
      {children}
    </Link>
  );
}
