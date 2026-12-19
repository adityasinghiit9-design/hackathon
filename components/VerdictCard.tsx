"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Barcode,
  CalendarClock,
  FileText,
  HelpCircle,
  MessageSquareWarning,
  Pill,
  Plus,
  SearchCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { VerdictResult } from "@/lib/engine/types";

interface VerdictCardProps {
  result: VerdictResult;
  onPrintSlip: () => void;
  onToggleComplaint: () => void;
  onScrollAlternatives: () => void;
  onAddToCabinet: () => void;
  addedToCabinet?: boolean;
  hasAlternatives: boolean;
}

export function VerdictCard({
  result,
  onPrintSlip,
  onToggleComplaint,
  onScrollAlternatives,
  onAddToCabinet,
  addedToCabinet = false,
  hasAlternatives,
}: VerdictCardProps) {
  const [speaking, setSpeaking] = useState(false);

  const isFlagged = result.verdict === "FLAGGED";
  const isNoMatch = result.verdict === "NO_MATCH";

  const visual = isFlagged
    ? {
        Icon: AlertTriangle,
        heading: "FLAGGED",
        kicker: "Exact batch alert match found",
        wrapper: "border-flagged-border bg-flagged-bg",
        badge: "bg-flagged text-white",
        iconWrap: "bg-flagged text-white",
        headingColor: "text-flagged",
      }
    : isNoMatch
    ? {
        Icon: SearchCheck,
        heading: "NO MATCH",
        kicker: `As of ${result.datasetAsOf} · Not proof of safety`,
        wrapper: "border-nomatch-border bg-nomatch-bg",
        badge: "bg-nomatch text-white",
        iconWrap: "bg-nomatch text-white",
        headingColor: "text-nomatch",
      }
    : {
        Icon: HelpCircle,
        heading: "NOT FULLY VERIFIABLE",
        kicker: result.ruleFired.label,
        wrapper: "border-verify-border bg-verify-bg",
        badge: "bg-verify text-white",
        iconWrap: "bg-verify text-white",
        headingColor: "text-verify",
      };

  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = `Verdict: ${visual.heading}. ${result.explanation}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-IN";
    utter.rate = 0.92;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  return (
    <section
      aria-live="assertive"
      aria-label={`Verdict: ${visual.heading}`}
      className={`animate-reveal rounded-2xl border-2 p-5 shadow-hero sm:p-7 ${visual.wrapper}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-sm sm:h-16 sm:w-16 ${visual.iconWrap}`}
          >
            <visual.Icon className="h-8 w-8 sm:h-9 sm:w-9" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block rounded-md px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-wider ${visual.badge}`}
              >
                Rule #{result.ruleFired.number}
              </span>
              {(result.matched?.fictional || result.nearMatches.some((n) => n.record.fictional) || isNoMatch) && (
                <span className="inline-block rounded-md border border-gold/70 bg-gold-soft px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-ink">
                  Demo data
                </span>
              )}
              <span className="font-mono text-xs font-semibold text-ink-muted">
                Dataset as of {result.datasetAsOf}
              </span>
            </div>

            <h2
              className={`mt-1.5 font-serif text-3xl font-bold leading-tight sm:text-4xl ${visual.headingColor}`}
            >
              {visual.heading}
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-ink-muted">{visual.kicker}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReadAloud}
          aria-label={speaking ? "Stop reading verdict aloud" : "Read verdict aloud"}
          className="btn-secondary shrink-0 text-sm"
        >
          {speaking ? (
            <>
              <VolumeX className="h-4 w-4" aria-hidden="true" /> Stop
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4" aria-hidden="true" /> Read aloud
            </>
          )}
        </button>
      </div>

      <p className="mt-4 max-w-3xl text-lg font-medium leading-relaxed text-ink">
        {result.explanation}
      </p>

      {/* Pack check banners (expiry + barcode structure) */}
      <div className="mt-4 flex flex-col gap-2">
        {result.packChecks.expiry === "expired" && (
          <div className="flex items-start gap-2.5 rounded-xl border border-flagged-border bg-white/80 px-3.5 py-2.5 text-sm font-semibold text-flagged">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{result.packChecks.expiryNote}</span>
          </div>
        )}
        {result.packChecks.expiry === "expiring_soon" && (
          <div className="flex items-start gap-2.5 rounded-xl border border-verify-border bg-white/80 px-3.5 py-2.5 text-sm font-semibold text-verify">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{result.packChecks.expiryNote}</span>
          </div>
        )}
        {result.packChecks.barcode !== "not_scanned" && (
          <div className="flex items-start gap-2.5 rounded-xl border border-border-strong bg-white/80 px-3.5 py-2.5 text-sm text-ink">
            <Barcode className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <span>
              <strong>Pack barcode check:</strong> {result.packChecks.barcodeNote}
            </span>
          </div>
        )}
      </div>

      {/* Matched record highlight */}
      {result.matched && (
        <div className="mt-4 rounded-xl border border-flagged-border/70 bg-white/85 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-flagged">
              Matched alert: {result.matched.id} ({result.matched.category})
            </p>
            <span className="font-mono text-xs text-ink-muted">
              Reported: {result.matched.reportDate} · Ref: {result.matched.reference}
            </span>
          </div>
          <p className="mt-1 font-medium text-ink">{result.matched.finding}</p>
        </div>
      )}

      {/* Checked pack summary */}
      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-border bg-white/70 p-3.5 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Medicine</dt>
          <dd className="font-semibold text-ink">
            {result.checkedInput.productName || <em className="text-verify">Missing</em>}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Manufacturer</dt>
          <dd className="font-semibold text-ink">
            {result.checkedInput.manufacturer || <em className="text-verify">Missing</em>}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Batch</dt>
          <dd className="font-mono font-semibold text-ink">
            {result.checkedInput.batch || <em className="font-sans text-verify">Missing</em>}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Expiry</dt>
          <dd className="font-mono font-semibold text-ink">
            {result.checkedInput.expiry || "Not entered"}
          </dd>
        </div>
      </dl>

      {/* Thumb-reachable actions */}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <button type="button" onClick={onPrintSlip} className="btn-primary text-sm">
          <FileText className="h-4 w-4" aria-hidden="true" />
          Print evidence slip
        </button>
        <button type="button" onClick={onToggleComplaint} className="btn-secondary text-sm">
          <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
          Draft complaint
        </button>
        {hasAlternatives && (
          <button type="button" onClick={onScrollAlternatives} className="btn-secondary text-sm">
            <Pill className="h-4 w-4" aria-hidden="true" />
            Same-salt options
          </button>
        )}
        <button
          type="button"
          onClick={onAddToCabinet}
          disabled={addedToCabinet}
          className="btn-secondary text-sm disabled:opacity-70"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {addedToCabinet ? "Saved to cabinet" : "Add to cabinet"}
        </button>
      </div>
    </section>
  );
}
