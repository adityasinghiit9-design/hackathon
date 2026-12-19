import React from "react";
import { Database, ExternalLink, ShieldCheck } from "lucide-react";
import { ALERTS, META } from "@/lib/data";
import { GlossaryPanel } from "@/components/GlossaryDrawer";

const DECISION_RULES = [
  { rule: 1, cond: "Product, manufacturer, or batch missing", verdict: "NOT_FULLY_VERIFIABLE", reason: "MISSING_IDENTIFIERS" },
  { rule: 2, cond: "Scanned GTIN present & mod-10 check digit invalid", verdict: "NOT_FULLY_VERIFIABLE", reason: "BARCODE_INVALID" },
  { rule: 3, cond: "Product (exact/alias) + manufacturer (exact/alias/token-set) + batch exact", verdict: "FLAGGED", reason: "EXACT_MATCH" },
  { rule: 4, cond: "Batch exact, only one of product or manufacturer matches", verdict: "NOT_FULLY_VERIFIABLE", reason: "PARTIAL_MATCH" },
  { rule: 5, cond: "Same product + manufacturer and batch Levenshtein distance = 1 (incl. O/0, I/1)", verdict: "NOT_FULLY_VERIFIABLE", reason: "NEAR_BATCH_MATCH" },
  { rule: 6, cond: "Pack expiry or mfg date predates coverageStart", verdict: "NOT_FULLY_VERIFIABLE", reason: "COVERAGE_GAP" },
  { rule: 7, cond: "Otherwise", verdict: "NO_MATCH", reason: "NO_ALERT_IN_DATASET" },
];

export default function AboutDataPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink sm:text-4xl">
          About the alert dataset &amp; rules
        </h1>
        <p className="mt-1 text-base text-ink-muted">
          Complete transparency on data coverage, fictional demo labels, deterministic decision rules, and where AI/LLMs are intentionally forbidden.
        </p>
      </div>

      {/* Coverage summary */}
      <section className="card-paper space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
            <Database className="h-5 w-5 text-gold" aria-hidden="true" />
            Dataset coverage
          </h2>
          <span className="rounded border border-gold/70 bg-gold-soft px-2.5 py-0.5 text-xs font-bold uppercase text-ink">
            100% Fictional Demo Data
          </span>
        </div>

        <dl className="grid gap-3 rounded-xl bg-cream/70 p-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold uppercase text-ink-muted">Dataset as of</dt>
            <dd className="font-mono text-lg font-bold text-ink">{META.asOf}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-ink-muted">Coverage start</dt>
            <dd className="font-mono text-lg font-bold text-ink">{META.coverageStart}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-ink-muted">Bundled alert rows</dt>
            <dd className="font-mono text-lg font-bold text-ink">{ALERTS.length}</dd>
          </div>
        </dl>

        <p className="text-sm leading-relaxed text-ink">{META.note}</p>

        <ul className="space-y-1.5 text-sm">
          {META.sources.map((src, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">{src.name}</span>
              {src.isDemo && (
                <span className="rounded bg-gold-soft px-1.5 py-0.5 text-[11px] font-bold text-ink">
                  Demo
                </span>
              )}
              {src.url && (
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink underline"
                >
                  Open official portal
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Deterministic decision table */}
      <section className="card-paper p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
          <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
          Deterministic verdict decision table
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Evaluated strictly top-to-bottom in pure TypeScript (<code>/lib/engine/verdict.ts</code>). First matching rule wins. Zero LLM calls.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-ink-muted">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Condition</th>
                <th className="py-2 pr-3">Verdict</th>
                <th className="py-2">Reason code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {DECISION_RULES.map((r) => (
                <tr key={r.rule}>
                  <td className="py-2.5 pr-3 font-mono font-bold text-ink">{r.rule}</td>
                  <td className="py-2.5 pr-3 text-ink">{r.cond}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs font-bold text-ink">
                    {r.verdict}
                  </td>
                  <td className="py-2.5 font-mono text-xs text-ink-muted">{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Grounded Glossary */}
      <GlossaryPanel />

      {/* Full fictional alert table */}
      <section className="card-paper p-5 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Bundled fictional alert records ({ALERTS.length})
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Every row below has <code>fictional: true</code>. Included to test exact matches, aliases, corporate suffix normalization, partial matches, and O/0 or I/1 near-miss traps. Scroll sideways on small screens to view all columns.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-ink-muted">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Manufacturer</th>
                <th className="py-2 pr-3">Batch</th>
                <th className="py-2 pr-3">Cat.</th>
                <th className="py-2">Report date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {ALERTS.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 pr-3 font-mono text-xs font-semibold text-ink">
                    {a.id}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-ink">{a.productName}</td>
                  <td className="py-2 pr-3 text-ink">{a.manufacturer}</td>
                  <td className="py-2 pr-3 font-mono text-ink">{a.batch}</td>
                  <td className="py-2 pr-3 text-xs font-bold text-ink">{a.category}</td>
                  <td className="py-2 font-mono text-xs text-ink-muted">{a.reportDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
