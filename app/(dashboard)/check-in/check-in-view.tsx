"use client";

import { useState } from "react";
import { QrCode, Search, CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { QrScanner } from "@/components/qr-scanner";
import { createClient } from "@/lib/supabase/client";

const initials = (name: string) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

const statusVariant: Record<string, "default" | "secondary" | "destructive"> = {
  active: "default",
  expired: "destructive",
  frozen: "secondary",
};

type SearchResult = {
  id: string;
  full_name: string;
  phone: string | null;
  status: string;
};

type RecentCheckin = { id: string; name: string; time: string };

export function CheckInView({
  todayCount,
  initialRecent,
}: {
  todayCount: number;
  initialRecent: RecentCheckin[];
}) {
  const [scanning, setScanning] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [scannedMember, setScannedMember] = useState<SearchResult | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [recent, setRecent] = useState(initialRecent);
  const [scanError, setScanError] = useState<string | null>(null);

  async function handleSearch(value: string) {
    setQuery(value);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, phone, memberships(status)")
      .eq("role", "member")
      .or(`full_name.ilike.%${value}%,phone.ilike.%${value}%`)
      .limit(5);

    setResults(
      (data ?? []).map((m) => {
        const membership = m.memberships as { status: string }[] | { status: string } | null;
        const status = Array.isArray(membership) ? membership[0]?.status : membership?.status;
        return { id: m.id, full_name: m.full_name, phone: m.phone, status: status ?? "inactive" };
      })
    );
  }

  async function handleScan(qrCode: string) {
    setScanning(false);
    setScanError(null);
    const res = await fetch("/api/checkin/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qrCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setScanError(data.error);
      return;
    }
    const membership = data.profile.memberships?.[0];
    setScannedMember({
      id: data.profile.id,
      full_name: data.profile.full_name,
      phone: data.profile.phone,
      status: membership?.status ?? "inactive",
    });
  }

  async function checkIn(member: SearchResult, fromScan: boolean) {
    setCheckingIn(true);
    const res = await fetch("/api/checkin/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: member.id }),
    });
    setCheckingIn(false);
    if (!res.ok) return;

    setRecent([
      { id: crypto.randomUUID(), name: member.full_name, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
      ...recent,
    ].slice(0, 8));

    if (fromScan) {
      setScannedMember(null);
    } else {
      setResults((r) => r.filter((m) => m.id !== member.id));
      setQuery("");
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight">Check-in</h1>
        <p className="text-sm text-muted-foreground">Front desk — {todayCount} check-ins today</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card className="gap-0 p-6 shadow-none">
            {scanning ? (
              <div className="flex flex-col items-center gap-3">
                <QrScanner onScan={handleScan} />
                <Button variant="outline" size="sm" onClick={() => setScanning(false)}>
                  Stop scanning
                </Button>
              </div>
            ) : (
              <button
                onClick={() => setScanning(true)}
                className="flex aspect-video w-full flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface transition-colors hover:border-primary/50 hover:bg-accent/40"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <QrCode className="h-8 w-8" strokeWidth={1.5} />
                </span>
                <span className="mt-4 text-base font-semibold">Scan QR Code</span>
                <span className="mt-1 text-xs text-muted-foreground">
                  Opens the camera to scan a member card
                </span>
              </button>
            )}
            {scanError && <p className="mt-3 text-center text-sm text-destructive">{scanError}</p>}
          </Card>

          <Card className="gap-0 p-5 shadow-none">
            <h2 className="text-sm font-semibold">Manual check-in</h2>
            <p className="text-xs text-muted-foreground">
              No QR code? Look the member up by name or phone.
            </p>
            <div className="relative mt-4">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search members…"
                className="pl-9"
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>

            {results.length > 0 && (
              <ul className="mt-3 divide-y divide-border overflow-hidden rounded-md border border-border">
                {results.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                      {initials(m.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{m.full_name}</div>
                      <div className="truncate text-xs text-muted-foreground">{m.phone ?? "No phone"}</div>
                    </div>
                    <Badge variant={statusVariant[m.status] ?? "secondary"}>{m.status}</Badge>
                    <Button
                      size="sm"
                      disabled={m.status !== "active" || checkingIn}
                      onClick={() => checkIn(m, false)}
                    >
                      Check in
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="gap-0 p-5 shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recently checked in</h2>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success" /> Live
            </span>
          </div>
          <ul className="mt-4 space-y-1">
            {recent.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/50">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                  {initials(c.name)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.name}</span>
                <span className="text-xs text-muted-foreground">{c.time}</span>
                <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.75} />
              </li>
            ))}
            {recent.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">No check-ins yet today.</li>
            )}
          </ul>
        </Card>
      </div>

      {scannedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 text-center shadow-lg">
            <button
              onClick={() => setScannedMember(null)}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"
              style={{ position: "absolute" }}
            >
              <X className="h-4 w-4" />
            </button>
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
              {initials(scannedMember.full_name)}
            </span>
            <h2 className="mt-3 text-lg font-semibold">{scannedMember.full_name}</h2>
            <p className="text-sm text-muted-foreground">{scannedMember.phone ?? "No phone on file"}</p>
            <div className="mt-3 flex justify-center">
              <Badge variant={statusVariant[scannedMember.status] ?? "secondary"}>
                {scannedMember.status}
              </Badge>
            </div>

            {scannedMember.status !== "active" && (
              <p className="mt-3 text-sm text-warning-foreground">
                Heads up — this member&apos;s status isn&apos;t active. Confirm with them before letting them in.
              </p>
            )}

            <div className="mt-5 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setScannedMember(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={checkingIn}
                onClick={() => checkIn(scannedMember, true)}
              >
                {checkingIn ? "Checking in…" : "Confirm check-in"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}