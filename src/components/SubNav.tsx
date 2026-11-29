"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Underlined section tabs that link to sub-pages. The first item matches only its exact path. */
export default function SubNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="subnav" aria-label="Sections">
      {items.map((it, i) => {
        const active = i === 0 ? path === it.href : path.startsWith(it.href);
        return <Link key={it.href} href={it.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>{it.label}</Link>;
      })}
    </nav>
  );
}
