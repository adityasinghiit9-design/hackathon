"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import jsQR from "jsqr";
import QRCode from "qrcode";
import {
  Camera,
  CameraOff,
  Flashlight,
  Lock,
  QrCode,
  X,
} from "lucide-react";
import { parseScanPayload } from "@/lib/engine/gs1";
import type { ParsedScan } from "@/lib/engine/types";

interface ScannerViewProps {
  onDecoded: (parsed: ParsedScan) => void;
  onClose?: () => void;
}

const SAMPLE_GS1_PAYLOAD = "(01)08901234567890(17)270600(10)HP2501";

export function ScannerView({ onDecoded, onClose }: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const jsqrIntervalRef = useRef<number | null>(null);
  const decodedOnceRef = useRef(false);

  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Tap Start camera to scan a barcode or QR on-device."
  );
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [sampleQrUrl, setSampleQrUrl] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (jsqrIntervalRef.current !== null) {
      window.clearInterval(jsqrIntervalRef.current);
      jsqrIntervalRef.current = null;
    }
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch {
        // ignore stop race
      }
      controlsRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setActive(false);
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handlePayload = useCallback(
    (rawText: string) => {
      if (decodedOnceRef.current) return;
      decodedOnceRef.current = true;
      stopCamera();
      const parsed = parseScanPayload(rawText);
      setStatusMessage(parsed.note);
      onDecoded(parsed);
    },
    [onDecoded, stopCamera]
  );

  const startCamera = async () => {
    setError(null);
    decodedOnceRef.current = false;

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError(
        "Camera access is not available in this browser (HTTPS or localhost is required). Use manual entry below."
      );
      return;
    }

    try {
      setStatusMessage("Requesting rear camera…");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();
      setActive(true);
      setStatusMessage("Point at the pack barcode, DataMatrix, or QR code…");

      // Check torch capability if supported on mobile Safari/Chrome
      const track = stream.getVideoTracks()[0];
      if (track && "getCapabilities" in track) {
        const caps = track.getCapabilities() as { torch?: boolean };
        if (caps.torch) setTorchSupported(true);
      }

      // Primary decoder: @zxing/browser (1D + DataMatrix + QR)
      const reader = new BrowserMultiFormatReader();
      controlsRef.current = await reader.decodeFromVideoElement(video, (result) => {
        if (result) {
          handlePayload(result.getText());
        }
      });

      // Fallback decoder: jsQR running on canvas frames every 350ms
      jsqrIntervalRef.current = window.setInterval(() => {
        if (decodedOnceRef.current || !videoRef.current || !canvasRef.current) return;
        const v = videoRef.current;
        if (v.readyState < 2 || v.videoWidth === 0) return;
        const c = canvasRef.current;
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(v, 0, 0, c.width, c.height);
        const imageData = ctx.getImageData(0, 0, c.width, c.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        if (qr?.data) {
          handlePayload(qr.data);
        }
      }, 350);
    } catch (err) {
      stopCamera();
      const message =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Camera permission was denied. No problem — use the manual form right below."
          : "Could not start the camera on this device. Use the manual form right below.";
      setError(message);
      setStatusMessage("Manual entry is always ready.");
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  // Demo helper: generate a real GS1 QR data URL on-device and decode it with jsQR
  const handleDemoSampleQr = async () => {
    try {
      setError(null);
      const dataUrl = await QRCode.toDataURL(SAMPLE_GS1_PAYLOAD, {
        width: 240,
        margin: 2,
        color: { dark: "#1F3A1F", light: "#FFFFFF" },
      });
      setSampleQrUrl(dataUrl);

      const img = new Image();
      img.onload = () => {
        const c = canvasRef.current;
        if (!c) return;
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, c.width, c.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        const payload = decoded?.data ?? SAMPLE_GS1_PAYLOAD;
        decodedOnceRef.current = false;
        const parsed = parseScanPayload(payload);
        // Prefill matching fictional demo product & manufacturer note cleanly
        onDecoded({
          ...parsed,
          productName: "Painrelief 500",
          manufacturer: "HealthPlus",
          note: "Sample GS1 QR decoded on-device with jsQR. Valid check digit — this does not confirm the pack is genuine.",
        });
      };
      img.src = dataUrl;
    } catch {
      setError("Could not generate sample QR in this browser.");
    }
  };

  return (
    <section className="card-paper p-5 sm:p-6" aria-label="On-device barcode and QR scanner">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="font-serif text-xl font-semibold text-ink">
            Scan pack barcode or QR
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-nomatch-border bg-nomatch-bg px-3 py-1 text-xs font-bold text-nomatch">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Scanned on this device. Nothing uploaded.
        </span>
      </div>

      <p className="mt-2 text-sm text-ink-muted">
        Photo uploads are intentionally disabled for privacy. Frames are decoded in your browser using ZXing (with jsQR fallback) and immediately discarded.
      </p>

      <div className="relative mt-4 overflow-hidden rounded-xl border-2 border-border-strong bg-ink/5">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`aspect-video w-full object-cover ${active ? "block" : "hidden"}`}
        />
        {active && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-6 h-0.5 rounded-full bg-gold shadow-[0_0_12px_rgba(184,144,43,0.9)] animate-scanline"
          />
        )}
        {!active && (
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-8 text-center">
            {sampleQrUrl ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sampleQrUrl}
                  alt="Sample GS1 QR code for Painrelief 500 batch HP2501"
                  className="mx-auto h-36 w-36 rounded-lg border border-border bg-white p-1"
                />
                <p className="font-mono text-xs text-ink-muted">{SAMPLE_GS1_PAYLOAD}</p>
              </div>
            ) : (
              <QrCode className="h-12 w-12 text-ink/50" aria-hidden="true" />
            )}
            <p aria-live="polite" className="max-w-md text-sm font-medium text-ink">
              {statusMessage}
            </p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-verify-border bg-verify-bg px-3.5 py-2.5 text-sm font-medium text-verify"
        >
          <CameraOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {!active ? (
          <button type="button" onClick={startCamera} className="btn-primary text-sm">
            <Camera className="h-4 w-4" aria-hidden="true" />
            Start camera
          </button>
        ) : (
          <button type="button" onClick={stopCamera} className="btn-secondary text-sm">
            <X className="h-4 w-4" aria-hidden="true" />
            Stop camera
          </button>
        )}

        {active && torchSupported && (
          <button type="button" onClick={toggleTorch} className="btn-secondary text-sm">
            <Flashlight className="h-4 w-4" aria-hidden="true" />
            {torchOn ? "Torch off" : "Torch on"}
          </button>
        )}

        <button type="button" onClick={handleDemoSampleQr} className="btn-secondary text-sm">
          <QrCode className="h-4 w-4" aria-hidden="true" />
          Decode sample GS1 QR (demo)
        </button>

        {onClose && (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="btn-secondary text-sm"
          >
            Enter manually instead
          </button>
        )}
      </div>
    </section>
  );
}
