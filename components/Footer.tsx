import React from "react";
import Link from "next/link";
import { META } from "@/lib/data";

export function Footer() {
  return (
    <footer className="no-print mt-14 border-t border-border bg-cream-deep/70">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-ink">
            Alert dataset as of {META.asOf} (coverage from {META.coverageStart}) · Fictional demo data
          </p>
          <p>
            No photo uploads. No dosage advice. No proof of safety or authenticity. Confirm medicine decisions with a licensed pharmacist or doctor.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4 font-semibold text-ink">
          <Link href="/about-data" className="underline underline-offset-4 hover:text-gold">
            Data sources &amp; limits
          </Link>
        </div>
      </div>
    </footer>
  );
}
