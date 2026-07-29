"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

const formatETB = (amount: number) =>
  `ETB ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

const initials = (name: string) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

type Plan = { id: string; name: string; price: number; duration_days: number; is_active: boolean };
type Staff = { id: string; full_name: string; role: string; is_active: boolean };

export function SettingsView({
  initialPlans, initialStaff, isOwner, currentUserId,
}: {
  initialPlans: Plan[];
  initialStaff: Staff[];
  isOwner: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [planOpen, setPlanOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [busyStaffId, setBusyStaffId] = useState<string | null>(null);

  async function toggleActive(id: string, value: boolean) {
    await fetch(`/api/plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: value }),
    });
    router.refresh();
  }

  async function toggleStaffActive(id: string, value: boolean) {
    setBusyStaffId(id);
    await fetch(`/api/profiles/${id}/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: value }),
    });
    setBusyStaffId(null);
    router.refresh();
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Plans, pricing and staff access</p>
      </div>

      <div className="space-y-4">
        <Card className="gap-0 overflow-hidden p-0 shadow-none">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Membership Plans</h2>
              <p className="text-xs text-muted-foreground">Pricing shown in Ethiopian Birr</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setPlanOpen(true)}>
              <Plus className="h-4 w-4" /> Add Plan
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Plan</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialPlans.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{formatETB(Number(p.price))}</TableCell>
                  <TableCell className="text-muted-foreground">{p.duration_days} days</TableCell>
                  <TableCell>
                    <Switch checked={p.is_active} onCheckedChange={(v) => toggleActive(p.id, v)} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" onClick={() => setEditingPlan(p)}>Edit</Button>
                  </TableCell>
                </TableRow>
              ))}
              {initialPlans.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No plans yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>

        <Card className="gap-0 overflow-hidden p-0 shadow-none">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Staff Accounts</h2>
              <p className="text-xs text-muted-foreground">Owner-only — staff cannot self-register</p>
            </div>
            <Button size="sm" variant="outline" disabled={!isOwner} onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" /> Add Staff
            </Button>
          </div>
          <ul className="divide-y divide-border">
            {initialStaff.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                  {initials(s.full_name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{s.full_name}</div>
                </div>
                <Badge variant={s.role === "owner" ? "default" : "secondary"} className="capitalize">
                  {s.role}
                </Badge>
                {!s.is_active && <Badge variant="destructive">Deactivated</Badge>}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!isOwner || s.role === "owner" || s.id === currentUserId || busyStaffId === s.id}
                  onClick={() => toggleStaffActive(s.id, !s.is_active)}
                >
                  {busyStaffId === s.id ? "Working…" : s.is_active ? "Deactivate" : "Reactivate"}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <PlanDialog
        open={planOpen || !!editingPlan}
        onOpenChange={(o) => { if (!o) { setPlanOpen(false); setEditingPlan(null); } }}
        plan={editingPlan}
        onSaved={() => { setEditingPlan(null); setPlanOpen(false); router.refresh(); }}
      />
      <InviteStaffDialog open={inviteOpen} onOpenChange={setInviteOpen} onCreated={() => router.refresh()} />
    </div>
  );
}

function PlanDialog({
  open, onOpenChange, plan, onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plan: Plan | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(plan?.name ?? "");
      setPrice(plan ? String(plan.price) : "");
      setDuration(plan ? String(plan.duration_days) : "");
      setError(null);
    }
  }, [open, plan]);

  async function handleSave() {
    if (!name || !price || !duration) {
      setError("All fields are required");
      return;
    }
    setLoading(true);
    setError(null);

    const url = plan ? `/api/plans/${plan.id}` : "/api/plans";
    const method = plan ? "PATCH" : "POST";
    const body = { name, price: Number(price), durationDays: Number(duration) };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Something went wrong");
      return;
    }
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{plan ? "Edit plan" : "Add membership plan"}</DialogTitle>
          <DialogDescription>
            {plan ? "Update this plan's pricing and duration." : "Define a new plan available to members."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">{error}</div>}
          <div className="space-y-1.5">
            <Label htmlFor="planName">Plan name</Label>
            <Input id="planName" placeholder="Monthly" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="price">Price (ETB)</Label>
              <Input id="price" type="number" placeholder="1400" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="duration">Duration (days)</Label>
              <Input id="duration" type="number" placeholder="30" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Saving…" : "Save plan"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InviteStaffDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successPassword, setSuccessPassword] = useState<string | null>(null);

  async function handleSave() {
    if (!fullName || !email) {
      setError("Full name and email are required");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong");
      return;
    }
    setSuccessPassword(data.tempPassword);
    onCreated();
  }

  function handleClose(o: boolean) {
    if (!o) {
      setFullName(""); setEmail(""); setSuccessPassword(null); setError(null);
    }
    onOpenChange(o);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add staff</DialogTitle>
          <DialogDescription>Create a new staff account.</DialogDescription>
        </DialogHeader>

        {successPassword ? (
          <div className="space-y-3">
            <p className="text-sm">Account created. Share these temporary credentials with them directly:</p>
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <div><span className="text-muted-foreground">Email:</span> {email}</div>
              <div><span className="text-muted-foreground">Temp password:</span> {successPassword}</div>
            </div>
            <p className="text-xs text-muted-foreground">They should change this password after first login.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {error && <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">{error}</div>}
            <div className="space-y-1.5">
              <Label htmlFor="staffName">Full name</Label>
              <Input id="staffName" placeholder="Meron Aklilu" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staffEmail">Email</Label>
              <Input id="staffEmail" type="email" placeholder="name@gymflow.et" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            {successPassword ? "Close" : "Cancel"}
          </Button>
          {!successPassword && (
            <Button onClick={handleSave} disabled={loading}>{loading ? "Creating…" : "Save"}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}