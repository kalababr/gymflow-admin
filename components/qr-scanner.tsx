"use client";

import { useEffect, useRef } from "react";

export function QrScanner({ onScan }: { onScan: (code: string) => void }) {
  const hasScanned = useRef(false);
  const isRunningRef = useRef(false);

  useEffect(() => {
    let html5QrCode: import("html5-qrcode").Html5Qrcode | null = null;
    let cancelled = false;

    async function safeStop() {
      if (html5QrCode && isRunningRef.current) {
        isRunningRef.current = false;
        try {
          await html5QrCode.stop();
        } catch {
          // already stopped or never fully started — safe to ignore
        }
      }
    }

    async function start() {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;

      html5QrCode = new Html5Qrcode("qr-reader");

      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            if (!hasScanned.current) {
              hasScanned.current = true;
              onScan(decodedText);
              safeStop();
            }
          },
          () => {
            // ignore per-frame "no QR found" errors, they fire constantly
          }
        );
        isRunningRef.current = true;
      } catch (err) {
        console.error("Camera start failed:", err);
      }
    }

    start();

    return () => {
      cancelled = true;
      safeStop();
    };
  }, [onScan]);

  return (
    <div
      id="qr-reader"
      className="w-full max-w-sm mx-auto rounded-xl overflow-hidden border border-border"
    />
  );
}