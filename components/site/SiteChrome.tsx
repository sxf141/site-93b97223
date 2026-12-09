"use client";

// The site's shared chrome. The header renders config.nav as the visible
// strip, paints config.brandLogo and marks the current page with
// aria-current — via usePathname, so pages pass only their config; the
// footer renders config.footerGroups so every legal page stays linkable.
// Free launch: no sign-in and no checkout live here yet.

import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { inlineCopy } from "./copy";

function isCurrent(href: string, path: string): boolean {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(href);
}

export function SiteHeader({
  config,
  currentPath,
}: {
  config: SiteConfig;
  currentPath?: string;
}) {
  const pathname = usePathname();
  const t = uiStringsFor(config.language);
  const path = pathname ?? currentPath ?? "/";
  const nav = config.nav;
  const navGroups = config.navGroups ?? [];
  const flat: { label: string; href: string }[] = [
    ...nav,
    ...navGroups.flatMap((g) => g.items),
  ].filter((link, i, all) => all.findIndex((l) => l.href === link.href) === i);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="/" aria-label={config.brandName}>
          {config.brandLogo ? (
            <img
              src={config.brandLogo}
              alt=""
              className="brand-logo"
              width={28}
              height={28}
            />
          ) : null}
          <span className="brand-name">{config.brandName}</span>
        </a>
        <nav className="site-nav" aria-label={t.mainNavLabel}>
          {nav.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={isCurrent(link.href, path) ? "page" : undefined}
            >
              {link.label}{" "}
            </a>
          ))}
        </nav>
        <a className="btn btn-primary header-cta" href="/">
          {t.headerCta}
        </a>
      </div>
      <nav className="mobile-menu" aria-label={t.mainNavLabel}>
        {flat.map((link) => (
          <a
            key={link.href}
            href={link.href}
            aria-current={isCurrent(link.href, path) ? "page" : undefined}
          >
            {link.label}{" "}
          </a>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <footer className="site-footer" aria-label={t.footerNavLabel}>
      <div className="container footer-grid">
        {(config.footerGroups ?? []).map((group) => (
          <div className="footer-group" key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container footer-note">
        {config.footerNote ? <p>{inlineCopy(config.footerNote, "footer-note")}</p> : null}
        {config.contactEmail ? (
          <p>
            <a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a>
          </p>
        ) : null}
        <p>© {new Date().getFullYear()} {config.brandName}</p>
      </div>
    </footer>
  );
}
