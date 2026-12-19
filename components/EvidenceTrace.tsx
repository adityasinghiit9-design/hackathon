"use client";

import React from "react";
import { ArrowRight, CheckCircle2, ClipboardList, MinusCircle, XCircle } from "lucide-react";
import type { FieldMatchStatus, VerdictResult } from "@/lib/engine/types";

interface EvidenceTraceProps {
  result: VerdictResult;
  onTrySuggestedBatch?: (batch: string) => void;
}

function StatusChip({ status }: { status: FieldMatchStatus }) {
  const styles: Record<FieldMatchStatus, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
    exact: {
      label: "Exact match",
      cls: "border-flagged-border bg-flagged-bg text-flagged",
      Icon: CheckCircle2,
    },
    alias: {
      label: "Alias match",
      cls: "border-flagged-border bg-flagged-bg text-flagged",
      Icon: CheckCircle2,
    },
    near: {
      label: "Near (1 char off)",
      cls: "border-verify-border bg-verify-bg text-verify",
      Icon: MinusCircle,
    },
    missing: {
      label: "Missing",
      cls: "border-verify-border bg-verify-bg text-verify",
      Icon: MinusCircle,
    },
    none: {
      label: "No match",
      cls: "border-border-strong bg-cream-deep text-ink-muted",
      Icon: XCircle,
    },
  };
  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${cfg.cls}`}
    >
      <cfg.Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export function EvidenceTrace({ result, onTrySuggestedBatch }: EvidenceTraceProps) {
  return (
    <section className="card-paper p-5 sm:p-6" aria-label="Evidence trace">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-gold" aria-hidden="true" />
          <h3 className="font-serif text-xl font-semibold text-ink">
            Why this verdict (Evidence trace)
          </h3>
        </div>
        <span className="rounded-md bg-cream-deep px-2.5 py-1 font-mono text-xs font-semibold text-ink">
          {result.reasons.join(", ")}
        </span>
      </div>

      {/* Rule that fired */}
      <div className="mt-4 rounded-xl border border-border bg-cream/70 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
          Decision rule fired (top-to-bottom deterministic table)
        </p>
        <p className="mt-1 text-base font-bold text-ink">
          Rule {result.ruleFired.number}: {result.ruleFired.label}
        </p>
        <p className="mt-1 text-sm text-ink-muted">{result.ruleFired.detail}</p>
      </div>

      {/* Field-by-field table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-ink-muted">
              <th className="py-2 pr-3 font-semibold">Field</th>
              <th className="py-2 pr-3 font-semibold">Your pack</th>
              <th className="py-2 font-semibold">Match status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-ink">Medicine name</td>
              <td className="py-2.5 pr-3 text-ink">
                {result.checkedInput.productName || "—"}
              </td>
              <td className="py-2.5">
                <StatusChip status={result.fieldMatches.product} />
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-ink">Manufacturer</td>
              <td className="py-2.5 pr-3 text-ink">
                {result.checkedInput.manufacturer || "—"}
              </td>
              <td className="py-2.5">
                <StatusChip status={result.fieldMatches.manufacturer} />
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-ink">Batch number</td>
              <td className="py-2.5 pr-3 font-mono text-ink">
                {result.checkedInput.batch || "—"}
              </td>
              <td className="py-2.5">
                <StatusChip status={result.fieldMatches.batch} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Near / Partial match candidates */}
      {result.nearMatches.length > 0 && (
        <div className="mt-5 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-verify">
            Close alert record(s) to double-check
          </p>
          {result.nearMatches.map((nm) => (
            <div
              key={`${nm.record.id}-${nm.matchType}`}
              className="rounded-xl border border-verify-border bg-verify-bg/60 p-3.5 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-ink">
                  {nm.record.productName} · {nm.record.manufacturer} · Batch{" "}
                  <span className="font-mono underline">{nm.record.batch}</span>
                </p>
                <span className="font-mono text-xs text-ink-muted">
                  {nm.record.id} · {nm.record.reportDate}
                </span>
              </div>
              <p className="mt-1 text-ink">{nm.why}</p>
              <p className="mt-1 text-xs text-ink-muted">{nm.record.finding}</p>
              {onTrySuggestedBatch && nm.matchType === "near_batch" && (
                <button
                  type="button"
                  onClick={() => onTrySuggestedBatch(nm.record.batch)}
                  className="touch-target mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-verify bg-white px-3 py-1.5 text-xs font-bold text-verify hover:bg-verify-bg"
                >
                  Check alert batch {nm.record.batch} instead
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Dataset metadata & limits */}
      <div className="mt-5 grid grid-cols-1 gap-2 rounded-xl bg-cream-deep/60 p-3.5 text-xs text-ink-muted sm:grid-cols-2">
        <p>
          <strong className="text-ink">Dataset as of:</strong>{" "}
          <span className="font-mono">{result.datasetAsOf}</span> (from{" "}
          <span className="font-mono">{result.coverageStart}</span>)
        </p>
        <p>
          <strong className="text-ink">Decision engine:</strong> Pure TypeScript rules (zero LLM calls)
        </p>
        {result.matched && (
          <>
            <p>
              <strong className="text-ink">Alert record ID:</strong>{" "}
              <span className="font-mono">{result.matched.id}</span>
            </p>
            <p>
              <strong className="text-ink">Official reference:</strong>{" "}
              <span className="font-mono">{result.matched.reference}</span>
            </p>
          </>
        )}
      </div>

      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-ink-muted">
        {result.disclaimers.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
