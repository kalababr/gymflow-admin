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

export default function MemberPage() {
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("useEffect is running");
    const tg = window.Telegram?.WebApp;
    tg?.ready();
    tg?.expand();

    const initData = tg?.initData ?? "";

    fetch("/api/member/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setProfile(data.profile);
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Something went wrong loading your account.");
        setLoading(false);
      });
  }, []);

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
        <p className="text-sm text-muted-foreground">
          {error ?? "Something went wrong."}
        </p>
      </div>
    );
  }

  const membership = profile.memberships?.[0];
  const planRaw = membership?.membership_plans;
  const planName = Array.isArray(planRaw) ? planRaw[0]?.name : planRaw?.name;
  const daysLeft = membership
    ? Math.ceil((new Date(membership.end_date).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <div className="min-h-screen bg-background px-5 py-6">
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
  );
}