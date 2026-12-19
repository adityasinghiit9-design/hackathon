"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CheckCircle2 } from "lucide-react";
import { ALERTS, ALTERNATIVES, INGREDIENTS, META } from "@/lib/data";
import { evaluatePack, findAlternativesForBrand } from "@/lib/engine";
import type { PackInput, ParsedScan, VerdictResult } from "@/lib/engine/types";
import { getCabinetDB } from "@/lib/cabinet/db";
import { saveCheckSlip } from "@/lib/utils/storage";
import { DemoChips } from "@/components/DemoChips";
import { ScannerView } from "@/components/ScannerView";
import { PackForm } from "@/components/PackForm";
import { VerdictCard } from "@/components/VerdictCard";
import { EvidenceTrace } from "@/components/EvidenceTrace";
import { SafetyBanner } from "@/components/SafetyBanner";
import { AltList } from "@/components/AltList";
import { ComplaintDraft } from "@/components/ComplaintDraft";

const EMPTY_INPUT: PackInput = {
  productName: "",
  manufacturer: "",
  batch: "",
  expiry: "",
  gtin: "",
  scanFormat: "manual",
};

export default function CheckPage() {
  const router = useRouter();
  const resultRef = useRef<HTMLDivElement | null>(null);
  const altRef = useRef<HTMLDivElement | null>(null);

  const [input, setInput] = useState<PackInput>(EMPTY_INPUT);
  const [result, setResult] = useState<VerdictResult | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [scanBanner, setScanBanner] = useState<string | null>(null);
  const [showComplaint, setShowComplaint] = useState(false);
  const [addedToCabinet, setAddedToCabinet] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const runCheck = (nextInput: PackInput) => {
    const verdictResult = evaluatePack(nextInput, ALERTS, META);
    setResult(verdictResult);
    setShowComplaint(false);
    setAddedToCabinet(false);
    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleDemoSelect = (demoInput: PackInput) => {
    const merged: PackInput = {
      ...EMPTY_INPUT,
      ...demoInput,
      scanFormat: "manual",
    };
    setInput(merged);
    setScanBanner(null);
    runCheck(merged);
  };

  const handleDecoded = (parsed: ParsedScan) => {
    const merged: PackInput = {
      productName: parsed.productName ?? input.productName ?? "",
      manufacturer: parsed.manufacturer ?? input.manufacturer ?? "",
      batch: parsed.batch ?? input.batch ?? "",
      expiry: parsed.expiry ?? input.expiry ?? "",
      mfgDate: parsed.mfgDate ?? input.mfgDate,
      gtin: parsed.gtin ?? "",
      rawScan: parsed.raw,
      scanFormat: parsed.status,
    };
    setInput(merged);
    setScanBanner(parsed.note);
    setShowScanner(false);
    // Run immediately if all core fields are filled; otherwise let user complete missing fields
    if (merged.productName && merged.manufacturer && merged.batch) {
      runCheck(merged);
    }
  };

  const handleReset = () => {
    setInput(EMPTY_INPUT);
    setResult(null);
    setScanBanner(null);
    setShowComplaint(false);
    setAddedToCabinet(false);
  };

  const handlePrintSlip = () => {
    if (!result) return;
    const saved = saveCheckSlip(result);
    router.push(`/slip/${saved.id}`);
  };

  const handleAddToCabinet = async () => {
    if (!result) return;
    const profile = findAlternativesForBrand(
      result.checkedInput.productName,
      INGREDIENTS,
      ALTERNATIVES
    ).profile;
    try {
      const db = getCabinetDB();
      await db.items.add({
        name: result.checkedInput.productName || "Unnamed medicine",
        manufacturer: result.checkedInput.manufacturer || undefined,
        ingredients: profile?.ingredients ?? [],
        strength: profile?.strength,
        batch: result.checkedInput.batch || undefined,
        expiry: result.checkedInput.expiry || undefined,
        addedAt: new Date().toISOString(),
      });
      setAddedToCabinet(true);
      setToast("Saved locally to your family cabinet.");
      window.setTimeout(() => setToast(null), 3500);
    } catch {
      setToast("Could not save to local browser storage.");
    }
  };

  const handleTrySuggestedBatch = (batch: string) => {
    const next: PackInput = { ...input, batch };
    setInput(next);
    runCheck(next);
  };

  const altMatch = useMemo(() => {
    if (!result?.checkedInput.productName) {
      return { profile: undefined, options: [] };
    }
    return findAlternativesForBrand(
      result.checkedInput.productName,
      INGREDIENTS,
      ALTERNATIVES
    );
  }, [result]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink sm:text-4xl">
            Check a medicine pack
          </h1>
          <p className="mt-1 text-base text-ink-muted">
            Scan a barcode locally, tap a fictional demo pack, or enter the printed strip details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowScanner((v) => !v)}
          className="btn-secondary text-sm"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          {showScanner ? "Hide scanner" : "Scan barcode / QR"}
        </button>
      </div>

      {/* One-tap demo pack chips */}
      <DemoChips onSelect={handleDemoSelect} />

      {/* On-device scanner (toggleable) */}
      {showScanner && (
        <ScannerView
          onDecoded={handleDecoded}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* Decoded feedback banner */}
      {scanBanner && (
        <div
          aria-live="polite"
          className="rounded-xl border border-gold/70 bg-gold-soft/80 px-4 py-3 text-sm font-medium text-ink"
        >
          <strong>Scan note:</strong> {scanBanner}
        </div>
      )}

      {/* Manual entry form */}
      <PackForm
        value={input}
        onChange={setInput}
        onSubmit={() => runCheck(input)}
        onReset={handleReset}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-nomatch-border bg-nomatch-bg px-4 py-2.5 text-sm font-semibold text-nomatch"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Verdict & Evidence section */}
      {result && (
        <div ref={resultRef} className="space-y-5 scroll-mt-24 pt-2">
          <SafetyBanner datasetAsOf={result.datasetAsOf} />

          <VerdictCard
            result={result}
            onPrintSlip={handlePrintSlip}
            onToggleComplaint={() => setShowComplaint((v) => !v)}
            onScrollAlternatives={() =>
              altRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
            onAddToCabinet={handleAddToCabinet}
            addedToCabinet={addedToCabinet}
            hasAlternatives={altMatch.options.length > 0}
          />

          <EvidenceTrace
            result={result}
            onTrySuggestedBatch={handleTrySuggestedBatch}
          />

          {showComplaint && <ComplaintDraft result={result} />}

          {altMatch.options.length > 0 && (
            <div ref={altRef} className="scroll-mt-24">
              <AltList profile={altMatch.profile} options={altMatch.options} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
