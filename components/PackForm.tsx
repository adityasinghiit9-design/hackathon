"use client";

import React from "react";
import { RotateCcw, Search } from "lucide-react";
import { MANUFACTURER_SUGGESTIONS, PRODUCT_SUGGESTIONS } from "@/lib/data";
import type { PackInput } from "@/lib/engine/types";

interface PackFormProps {
  value: PackInput;
  onChange: (next: PackInput) => void;
  onSubmit: () => void;
  onReset: () => void;
}

export function PackForm({ value, onChange, onSubmit, onReset }: PackFormProps) {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="card-paper space-y-4 p-5 sm:p-6"
      aria-label="Medicine pack details"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Enter pack details
        </h2>
        <span className="text-xs font-semibold text-ink-muted">
          Checked locally on this device
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pack-product"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            Medicine name
          </label>
          <input
            id="pack-product"
            name="productName"
            type="text"
            list="product-suggestions"
            autoComplete="off"
            placeholder="e.g. Painrelief 500"
            value={value.productName ?? ""}
            onChange={(e) => onChange({ ...value, productName: e.target.value })}
            className="touch-target w-full rounded-xl border border-border-strong bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/60"
          />
          <datalist id="product-suggestions">
            {PRODUCT_SUGGESTIONS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor="pack-mfg"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            Manufacturer
          </label>
          <input
            id="pack-mfg"
            name="manufacturer"
            type="text"
            list="mfg-suggestions"
            autoComplete="off"
            placeholder="e.g. HealthPlus"
            value={value.manufacturer ?? ""}
            onChange={(e) => onChange({ ...value, manufacturer: e.target.value })}
            className="touch-target w-full rounded-xl border border-border-strong bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/60"
          />
          <datalist id="mfg-suggestions">
            {MANUFACTURER_SUGGESTIONS.map((mfg) => (
              <option key={mfg} value={mfg} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor="pack-batch"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            Batch / Lot number
          </label>
          <input
            id="pack-batch"
            name="batch"
            type="text"
            autoComplete="off"
            placeholder="e.g. HP2501"
            value={value.batch ?? ""}
            onChange={(e) => onChange({ ...value, batch: e.target.value })}
            className="touch-target w-full rounded-xl border border-border-strong bg-white px-3.5 py-2.5 font-mono text-base uppercase text-ink placeholder:font-sans placeholder:normal-case placeholder:text-ink-muted/60"
          />
          <p className="mt-1 text-xs text-ink-muted">
            Leave blank to see honest <span className="font-semibold">NOT FULLY VERIFIABLE</span>.
          </p>
        </div>

        <div>
          <label
            htmlFor="pack-expiry"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            Expiry date <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input
            id="pack-expiry"
            name="expiry"
            type="text"
            placeholder="YYYY-MM or YYYY-MM-DD"
            value={value.expiry ?? ""}
            onChange={(e) => onChange({ ...value, expiry: e.target.value })}
            className="touch-target w-full rounded-xl border border-border-strong bg-white px-3.5 py-2.5 font-mono text-base text-ink placeholder:font-sans placeholder:text-ink-muted/60"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="pack-gtin"
          className="mb-1 block text-sm font-semibold text-ink"
        >
          Barcode GTIN <span className="font-normal text-ink-muted">(optional — auto-filled when scanned)</span>
        </label>
        <input
          id="pack-gtin"
          name="gtin"
          type="text"
          inputMode="numeric"
          placeholder="8, 12, 13, or 14 digits"
          value={value.gtin ?? ""}
          onChange={(e) => onChange({ ...value, gtin: e.target.value })}
          className="touch-target w-full rounded-xl border border-border-strong bg-white px-3.5 py-2.5 font-mono text-base text-ink placeholder:font-sans placeholder:text-ink-muted/60"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" className="btn-primary flex-1 sm:flex-none">
          <Search className="h-5 w-5" aria-hidden="true" />
          Check medicine pack
        </button>
        <button type="button" onClick={onReset} className="btn-secondary">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Clear
        </button>
      </div>
    </form>
  );
}
