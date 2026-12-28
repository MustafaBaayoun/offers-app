"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons = {
  "/": "M4 20V10M10 20V4M16 20v-7M22 20H2",
  "/offers": "M3 12V3h9l9 9-9 9zM7.5 7.5h.01",
  "/redeem": "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16",
  "/plans": "M3 6h18v12H3zM3 10h18",
  "/admin": "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4",
};

export function Nav({ links }: { links: { href: keyof typeof icons; label: string }[] }) {
  const path = usePathname();
  return (
    <nav>
      {links.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={path === href || (href !== "/" && path.startsWith(`${href}/`)) ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[href]} /></svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
