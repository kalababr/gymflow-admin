"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

type MemberProfile = {
  id: string;
  full_name: string;
  qr_code: string;
  memberships: {
    status: string;
    end_date: string;
    membership_plans: { name: string } | { name: string }[];
  }[];
};

type GymClass = {
  id: string;
  name: string;
  day: string;
  classDate: string;
  start: string;
  end: string;
  capacity: number;
  trainer: string;
  booked: number;
  myBookingId: string | null;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        ready: () => void;
        expand: () => void;
      };
    };
  }
}

function getInitData() {
  return window.Telegram?.WebApp?.initData ?? "";
}

export default function MemberPage() {
  const [tab, setTab] = useState<"membership" | "classes">("membership");
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyClassId, setBusyClassId] = useState<string | null>(null);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    tg?.ready();
    tg?.expand();

    fetch("/api/member/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: getInitData() }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setProfile(data.profile);
        setLoading(false);
      })
      .catch(() => {
        setError("Something went wrong loading your account.");
        setLoading(false);
      });
  }, []);

  function loadClasses() {
    fetch("/api/member/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: getInitData() }),
    })
      .then((res) => res.json())
      .then((data) => setClasses(data.classes ?? []));
  }

  useEffect(() => {
    if (tab === "classes") loadClasses();
  }, [tab]);

  async function bookClass(c: GymClass) {
    setBusyClassId(c.id);
    const res = await fetch("/api/member/classes/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: getInitData(), classId: c.id, classDate: c.classDate }),
    });
    const data = await res.json();
    setBusyClassId(null);
    if (!res.ok) {
      alert(data.error ?? "Something went wrong");
      return;
    }
    loadClasses();
  }

  async function cancelBooking(c: GymClass) {
    if (!c.myBookingId) return;
    setBusyClassId(c.id);
    await fetch("/api/member/classes/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: getInitData(), bookingId: c.myBookingId }),
    });
    setBusyClassId(null);
    loadClasses();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
        <p className="text-sm text-muted-foreground">{error ?? "Something went wrong."}</p>
      </div>
    );
  }

  const membership = profile.memberships?.[0];
  const planRaw = membership?.membership_plans;
  const planName = Array.isArray(planRaw) ? planRaw[0]?.name : planRaw?.name;
  const daysLeft = membership
    ? Math.ceil((new Date(membership.end_date).getTime() - Date.now()) / 86400000)
    : null;

  const groupedByDay = classes.reduce<Record<string, GymClass[]>>((acc, c) => {
    (acc[c.day] ??= []).push(c);
    return acc;
  }, {});
  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="flex border-b border-border">
        <button
          onClick={() => setTab("membership")}
          className={`flex-1 py-3 text-sm font-medium ${tab === "membership" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
        >
          My Membership
        </button>
        <button
          onClick={() => setTab("classes")}
          className={`flex-1 py-3 text-sm font-medium ${tab === "classes" ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
        >
          Classes
        </button>
      </div>

      {tab === "membership" && (
        <div className="px-5 py-6">
          <h1 className="text-lg font-semibold">Hi, {profile.full_name.split(" ")[0]}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {planName ?? "No active plan"} · {membership?.status ?? "inactive"}
            {daysLeft !== null && daysLeft > 0 ? ` · ${daysLeft} days left` : ""}
          </p>

          <div className="flex flex-col items-center rounded-xl border border-border bg-card p-6">
            <p className="text-xs text-muted-foreground mb-4">Show this at the front desk</p>
            <QRCodeSVG value={profile.qr_code} size={200} />
          </div>
        </div>
      )}

      {tab === "classes" && (
        <div className="px-4 py-5 space-y-5">
          {dayOrder.map((day) => {
            const dayClasses = (groupedByDay[day] ?? []).sort((a, b) => a.start.localeCompare(b.start));
            if (dayClasses.length === 0) return null;
            return (
              <div key={day}>
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  {day}
                </h2>
                <div className="space-y-2">
                  {dayClasses.map((c) => {
                    const full = c.booked >= c.capacity && !c.myBookingId;
                    return (
                      <div key={c.id} className="rounded-lg border border-border bg-card p-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="text-sm font-medium">{c.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {c.start} – {c.end} · {c.trainer}
                            </div>
                          </div>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {c.booked}/{c.capacity}
                          </span>
                        </div>
                        <button
                          disabled={busyClassId === c.id || full}
                          onClick={() => (c.myBookingId ? cancelBooking(c) : bookClass(c))}
                          className={`mt-2 w-full rounded-md py-1.5 text-xs font-medium transition-colors ${
                            c.myBookingId
                              ? "border border-destructive text-destructive"
                              : full
                              ? "bg-muted text-muted-foreground"
                              : "bg-primary text-primary-foreground"
                          }`}
                        >
                          {busyClassId === c.id
                            ? "Working…"
                            : c.myBookingId
                            ? "Cancel booking"
                            : full
                            ? "Full"
                            : "Book class"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {classes.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-10">
              No classes scheduled yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}