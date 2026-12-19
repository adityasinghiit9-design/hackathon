import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  HelpCircle,
  Lock,
  Pill,
  SearchCheck,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { META } from "@/lib/data";

export default function HomePage() {
  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-border-strong bg-surface p-6 shadow-hero sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold/10 blur-2xl"
        />
        <div className="relative max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold-soft px-3 py-1 text-ink">
              <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              Challenge CV-P03-019 · Demo Dataset {META.asOf}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-nomatch-border bg-nomatch-bg px-3 py-1 text-nomatch">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              On-device · Zero uploads
            </span>
          </div>

          <h1 className="font-serif text-4xl font-bold leading-[1.1] text-ink sm:text-5xl">
            Honest medicine batch alerts, without false promises.
          </h1>

          <p className="text-lg leading-relaxed text-ink-muted sm:text-xl">
            Most apps tell you a medicine is safe. We refuse to. MedSafe checks your exact pack against a dated alert dataset, shows the rule-by-rule evidence, and tells you clearly what we cannot know.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/check" className="btn-primary text-base">
              Check a medicine
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link href="/cabinet" className="btn-secondary text-base">
              Family cabinet
            </Link>
            <Link
              href="/about-data"
              className="touch-target inline-flex items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-gold"
            >
              View alert data &amp; rules
            </Link>
          </div>
        </div>
      </section>

      {/* Three verdicts */}
      <section aria-labelledby="verdicts-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="verdicts-heading" className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Exactly three verdicts
          </h2>
          <p className="text-sm font-semibold text-ink-muted">
            Pure deterministic code · Never decided by an LLM
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border-2 border-flagged-border bg-flagged-bg/85 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-flagged text-white">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-serif text-2xl font-bold text-flagged">FLAGGED</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">
              Product, manufacturer, and batch match an alert row exactly. Shows the official finding, report date, reference, and printable evidence slip.
            </p>
          </article>

          <article className="rounded-2xl border-2 border-nomatch-border bg-nomatch-bg/85 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-nomatch text-white">
              <SearchCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-serif text-2xl font-bold text-nomatch">NO MATCH</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">
              No alert found in our dataset as of {META.asOf}. Explicitly <strong>not</strong> proof of safety or authenticity.
            </p>
          </article>

          <article className="rounded-2xl border-2 border-verify-border bg-verify-bg/85 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-verify text-white">
              <HelpCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-serif text-2xl font-bold text-verify">
              NOT FULLY VERIFIABLE
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">
              Honest uncertainty when fields are missing, barcode check digit fails, a batch is 1 character off, or the pack predates coverage.
            </p>
          </article>
        </div>
      </section>

      {/* Capabilities grid */}
      <section aria-label="Key capabilities" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-paper p-5">
          <Lock className="h-6 w-6 text-gold" aria-hidden="true" />
          <h3 className="mt-2.5 font-serif text-lg font-semibold text-ink">
            Private on-device scan
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            ZXing + jsQR barcode and GS1 QR decoding happens locally. No photo uploads.
          </p>
        </div>
        <div className="card-paper p-5">
          <FileText className="h-6 w-6 text-gold" aria-hidden="true" />
          <h3 className="mt-2.5 font-serif text-lg font-semibold text-ink">
            Evidence slip &amp; draft
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            Print a single-page A4 evidence slip and copy a prefilled complaint draft.
          </p>
        </div>
        <div className="card-paper p-5">
          <Pill className="h-6 w-6 text-gold" aria-hidden="true" />
          <h3 className="mt-2.5 font-serif text-lg font-semibold text-ink">
            Strict same-salt options
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            Only shows alternatives matching identical salt, strength, and dosage form.
          </p>
        </div>
        <div className="card-paper p-5">
          <ShieldAlert className="h-6 w-6 text-gold" aria-hidden="true" />
          <h3 className="mt-2.5 font-serif text-lg font-semibold text-ink">
            Household cabinet
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            Stored in IndexedDB. Flags duplicate ingredients, allergies, expiry, and alerted batches.
          </p>
        </div>
      </section>

      {/* Thesis callout */}
      <section className="rounded-2xl border border-gold/60 bg-gold-soft/75 p-6 text-center sm:p-8">
        <blockquote className="mx-auto max-w-3xl font-serif text-xl font-medium italic text-ink sm:text-2xl">
          &ldquo;We never ask an AI model whether a medicine is safe. Every verdict is traceable to a numbered rule, exact pack fields, and a dated dataset.&rdquo;
        </blockquote>
        <div className="mt-5">
          <Link href="/check" className="btn-primary text-sm">
            Try the three demo packs now
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
