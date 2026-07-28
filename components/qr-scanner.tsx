"use client";

import { useEffect, useRef } from "react";

export function QrScanner({ onScan }: { onScan: (code: string) => void }) {
  const scannerRef = useRef<HTMLDivElement>(null);
  const hasScanned = useRef(false);

  useEffect(() => {
    let html5QrCode: import("html5-qrcode").Html5Qrcode | null = null;

    async function start() {
      const { Html5Qrcode } = await import("html5-qrcode");
      html5QrCode = new Html5Qrcode("qr-reader");

      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            if (!hasScanned.current) {
              hasScanned.current = true;
              onScan(decodedText);
              html5QrCode?.stop().catch(() => {});
            }
          },
          () => {
            // ignore per-frame "no QR found" errors, they fire constantly
          }
        );
      } catch (err) {
        console.error("Camera start failed:", err);
      }
    }

    start();

    return () => {
      html5QrCode?.stop().catch(() => {});
    };
  }, [onScan]);

  return (
    <div
      id="qr-reader"
      ref={scannerRef}
      className="w-full max-w-sm mx-auto rounded-xl overflow-hidden border border-border"
    />
  );
}