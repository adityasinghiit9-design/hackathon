"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, ShieldCheck } from "lucide-react";
import { getCheckSlip, type SavedCheckSlip } from "@/lib/utils/storage";
import { ComplaintDraft } from "@/components/ComplaintDraft";

export default function EvidenceSlipPage() {
  const params = useParams<{ id: string }>();
  const [slip, setSlip] = useState<SavedCheckSlip | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!params?.id) {
      setLoaded(true);
      return;
    }
    const found = getCheckSlip(params.id);
    setSlip(found ?? null);
    setLoaded(true);
  }, [params?.id]);

  if (!loaded) {
    return <p className="py-10 text-center text-ink-muted">Loading evidence slip…</p>;
  }

  if (!slip) {
    return (
      <div className="card-paper space-y-4 p-8 text-center">
        <h1 className="font-serif text-2xl font-bold text-ink">
          Evidence slip not found on this device
        </h1>
        <p className="text-sm text-ink-muted">
          Evidence slips are stored locally in your browser only — nothing is uploaded to a server. Check a medicine pack again to generate a fresh slip.
        </p>
        <Link href="/check" className="btn-primary text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Check a medicine
        </Link>
      </div>
    );
  }

  const { result } = slip;

  return (
    <div className="space-y-6">
      {/* Screen-only toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/check" className="btn-secondary text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to check
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary text-sm"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print A4 evidence slip
        </button>
      </div>

      {/* Printable A4 single-page sheet (QR-free, signature-free) */}
      <article className="print-sheet rounded-2xl border-2 border-ink bg-white p-6 shadow-card sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold bg-ink text-cream">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-ink">
                MedSafe Evidence Slip
              </h1>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Challenge CV-P03-019 · Batch Alert Check Record
              </p>
            </div>
          </div>
          <div className="text-left font-mono text-xs text-ink-muted sm:text-right">
            <p>Slip ID: {slip.id}</p>
            <p>Checked: {slip.createdAt.replace("T", " ").slice(0, 19)} UTC</p>
            <p>Dataset as of: {result.datasetAsOf}</p>
          </div>
        </header>

        {/* Verdict block */}
        <section className="mt-5 rounded-xl border-2 border-ink/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Deterministic Verdict (Rule #{result.ruleFired.number})
              </p>
              <p className="mt-0.5 font-serif text-3xl font-bold text-ink">
                {result.verdict.replaceAll("_", " ")}
              </p>
            </div>
            <span className="rounded border border-ink px-2.5 py-1 font-mono text-xs font-bold uppercase text-ink">
              {result.reasons.join(", ")}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            {result.explanation}
          </p>
        </section>

        {/* Pack details */}
        <section className="mt-5">
          <h2 className="font-serif text-lg font-semibold text-ink">
            Checked Pack Details
          </h2>
          <table className="mt-2 w-full border-collapse text-left text-sm">
            <tbody>
              <tr className="border-t border-border">
                <th className="w-44 py-2 pr-4 font-semibold text-ink-muted">Medicine Name</th>
                <td className="py-2 font-semibold text-ink">
                  {result.checkedInput.productName || "(missing)"}
                </td>
                <td className="py-2 text-right font-mono text-xs uppercase text-ink-muted">
                  match: {result.fieldMatches.product}
                </td>
              </tr>
              <tr className="border-t border-border">
                <th className="py-2 pr-4 font-semibold text-ink-muted">Manufacturer</th>
                <td className="py-2 font-semibold text-ink">
                  {result.checkedInput.manufacturer || "(missing)"}
                </td>
                <td className="py-2 text-right font-mono text-xs uppercase text-ink-muted">
                  match: {result.fieldMatches.manufacturer}
                </td>
              </tr>
              <tr className="border-t border-border">
                <th className="py-2 pr-4 font-semibold text-ink-muted">Batch Number</th>
                <td className="py-2 font-mono font-semibold text-ink">
                  {result.checkedInput.batch || "(missing)"}
                </td>
                <td className="py-2 text-right font-mono text-xs uppercase text-ink-muted">
                  match: {result.fieldMatches.batch}
                </td>
              </tr>
              <tr className="border-t border-border">
                <th className="py-2 pr-4 font-semibold text-ink-muted">Expiry Date</th>
                <td className="py-2 font-mono text-ink">
                  {result.checkedInput.expiry || "(not provided)"}
                </td>
                <td className="py-2 text-right font-mono text-xs uppercase text-ink-muted">
                  status: {result.packChecks.expiry}
                </td>
              </tr>
              <tr className="border-b border-t border-border">
                <th className="py-2 pr-4 font-semibold text-ink-muted">Barcode / GTIN</th>
                <td className="py-2 font-mono text-ink">
                  {result.checkedInput.gtin || "(not scanned)"}
                </td>
                <td className="py-2 text-right font-mono text-xs uppercase text-ink-muted">
                  {result.packChecks.barcode}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Source & matched record */}
        {result.matched && (
          <section className="mt-5 rounded-xl border border-border-strong bg-cream/50 p-4 text-sm">
            <h2 className="font-serif text-lg font-semibold text-ink">
              Matched Alert Source
            </h2>
            <dl className="mt-2 grid gap-2 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase text-ink-muted">Alert ID</dt>
                <dd className="font-mono font-semibold text-ink">
                  {result.matched.id}{" "}
                  {result.matched.fictional ? "(FICTIONAL DEMO DATA)" : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-ink-muted">Reference</dt>
                <dd className="font-mono text-ink">{result.matched.reference}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-ink-muted">Report Date</dt>
                <dd className="font-mono text-ink">{result.matched.reportDate}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-ink-muted">Category</dt>
                <dd className="font-semibold text-ink">{result.matched.category}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-ink-muted">Finding</dt>
                <dd className="font-medium text-ink">{result.matched.finding}</dd>
              </div>
            </dl>
          </section>
        )}

        {/* Limitations & safety boundary */}
        <footer className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-ink-muted">
          <p className="font-bold text-ink">Limits &amp; Disclaimer:</p>
          <p className="mt-1">
            This slip records an automated, deterministic check against a bundled dataset covering{" "}
            <span className="font-mono">{result.coverageStart}</span> to{" "}
            <span className="font-mono">{result.datasetAsOf}</span>. A &ldquo;NO MATCH&rdquo; result is NOT proof of safety or authenticity. This document carries no dosage advice, no authenticity certificate, and no signature or QR code. Always verify current official drug alerts (e.g., CDSCO / PvPI) and consult a licensed pharmacist or doctor.
          </p>
          {result.matched?.fictional && (
            <p className="mt-2 font-bold text-flagged">
              DEMO NOTICE: The matched alert row above is fictional data created for hackathon demonstration. Do not submit it as an official complaint.
            </p>
          )}
        </footer>
      </article>

      {/* Screen-only complaint draft companion */}
      <div className="no-print">
        <ComplaintDraft result={result} checkedAtIso={slip.createdAt} />
      </div>
    </div>
  );
}
