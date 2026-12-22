"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/BrandMark";
import { DEMO_ROOM_ID } from "@/lib/session";
import "@/app/site-header.css";

const LINKS = [
  { href: `/room/${DEMO_ROOM_ID}`, label: "Demo" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/results", label: "Results" },
  { href: "/about", label: "About" },
];

/** The site's one header, on every page but the meeting room. */
export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link href="/" aria-label="Meeting Translate, home">
        <Wordmark compact />
      </Link>
      <nav aria-label="Site">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
