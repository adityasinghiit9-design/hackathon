"use client";

import React from "react";
import { AlertTriangle, HelpCircle, SearchCheck, Sparkles } from "lucide-react";
import { DEMO_PACKS } from "@/lib/data";
import type { PackInput } from "@/lib/engine/types";

interface DemoChipsProps {
  onSelect: (input: PackInput) => void;
  compact?: boolean;
}

export function DemoChips({ onSelect, compact = false }: DemoChipsProps) {
  return (
    <section aria-label="Try a demo pack" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
          <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
          Try a fictional demo pack (one tap)
        </p>
        <span className="rounded border border-gold/60 bg-gold-soft px-2 py-0.5 text-xs font-semibold text-ink">
          Demo data only
        </span>
      </div>

      <div
        className={`grid gap-2.5 ${
          compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        }`}
      >
        {DEMO_PACKS.map((demo) => {
          const Icon =
            demo.expected === "FLAGGED"
              ? AlertTriangle
              : demo.expected === "NO_MATCH"
              ? SearchCheck
              : HelpCircle;
          const accent =
            demo.expected === "FLAGGED"
              ? "border-flagged-border bg-flagged-bg/70 hover:bg-flagged-bg"
              : demo.expected === "NO_MATCH"
              ? "border-nomatch-border bg-nomatch-bg/70 hover:bg-nomatch-bg"
              : "border-verify-border bg-verify-bg/70 hover:bg-verify-bg";
          const iconColor =
            demo.expected === "FLAGGED"
              ? "text-flagged"
              : demo.expected === "NO_MATCH"
              ? "text-nomatch"
              : "text-verify";

          return (
            <button
              key={demo.id}
              type="button"
              onClick={() => onSelect(demo.input)}
              className={`touch-target flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left transition-colors ${accent}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink">{demo.label}</span>
                <span className="block text-xs text-ink-muted">{demo.sublabel}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
