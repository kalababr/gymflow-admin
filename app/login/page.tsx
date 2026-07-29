"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const notStaffError = searchParams.get("error") === "not_staff";
  const deactivatedError = searchParams.get("error") === "deactivated";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Dumbbell className="h-4.5 w-4.5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">GymFlow</span>
        </div>

        <Card className="gap-0 p-6 shadow-none">
          <h1 className="text-base font-semibold">Sign in to your account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Staff access only — accounts are created by the gym owner.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {notStaffError && (
              <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">
                This account isn&apos;t a staff account. Members use the mobile app instead.
              </div>
            )}
            {deactivatedError && (
              <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">
                This account has been deactivated. Contact the gym owner.
              </div>
            )}
            {error && (
              <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@gymflow.et"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Forgot your password? Ask the owner to reset it.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}