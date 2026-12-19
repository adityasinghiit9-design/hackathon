"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Contrast, ShieldCheck, Type } from "lucide-react";
import { useA11y } from "./Providers";

const NAV_LINKS = [
  { href: "/check", label: "Check pack" },
  { href: "/cabinet", label: "Cabinet" },
  { href: "/about-data", label: "About data" },
];

export function Header() {
  const pathname = usePathname();
  const { largeText, highContrast, toggleLargeText, toggleHighContrast } = useA11y();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-border-strong bg-cream shadow-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="touch-target inline-flex items-center gap-2.5 rounded-lg pr-2 font-serif text-xl font-semibold text-ink whitespace-nowrap"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/60 bg-ink text-cream">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              MedSafe
              <span className="ml-1.5 inline-block rounded border border-gold/50 bg-gold-soft px-1.5 py-0.5 align-middle font-sans text-[11px] font-semibold uppercase tracking-wide text-ink">
                Demo Data
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-1 sm:hidden">
            <button
              type="button"
              onClick={toggleLargeText}
              aria-pressed={largeText}
              title={largeText ? "Normal text size" : "Large text mode"}
              aria-label={largeText ? "Disable large text mode" : "Enable large text mode"}
              className={`touch-target inline-flex items-center justify-center rounded-lg border px-2 text-xs font-bold transition-colors ${
                largeText
                  ? "border-ink bg-ink text-cream"
                  : "border-border-strong bg-surface text-ink hover:bg-cream-deep"
              }`}
            >
              <Type className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              title={highContrast ? "Standard contrast" : "High contrast mode"}
              aria-label={highContrast ? "Disable high contrast mode" : "Enable high contrast mode"}
              className={`touch-target inline-flex items-center justify-center rounded-lg border px-2 text-xs font-bold transition-colors ${
                highContrast
                  ? "border-ink bg-ink text-cream"
                  : "border-border-strong bg-surface text-ink hover:bg-cream-deep"
              }`}
            >
              <Contrast className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:overflow-visible sm:pb-0"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`touch-target inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-ink text-cream"
                    : "text-ink hover:bg-cream-deep"
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          <div className="ml-1 hidden items-center gap-1 border-l border-border pl-2 sm:flex">
            <button
              type="button"
              onClick={toggleLargeText}
              aria-pressed={largeText}
              title={largeText ? "Normal text size" : "Large text mode"}
              aria-label={largeText ? "Disable large text mode" : "Enable large text mode"}
              className={`touch-target inline-flex items-center justify-center rounded-lg border px-2.5 text-xs font-bold transition-colors ${
                largeText
                  ? "border-ink bg-ink text-cream"
                  : "border-border-strong bg-surface text-ink hover:bg-cream-deep"
              }`}
            >
              <Type className="h-4 w-4" aria-hidden="true" />
              <span className="ml-1 hidden md:inline">{largeText ? "24px" : "18px"}</span>
            </button>
            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              title={highContrast ? "Standard contrast" : "High contrast mode"}
              aria-label={highContrast ? "Disable high contrast mode" : "Enable high contrast mode"}
              className={`touch-target inline-flex items-center justify-center rounded-lg border px-2.5 text-xs font-bold transition-colors ${
                highContrast
                  ? "border-ink bg-ink text-cream"
                  : "border-border-strong bg-surface text-ink hover:bg-cream-deep"
              }`}
            >
              <Contrast className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
