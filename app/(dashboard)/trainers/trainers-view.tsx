"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initials = (name: string) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

type Trainer = {
  id: string;
  name: string;
  phone: string | null;
  isActive: boolean;
  specialties: string[];
  classes: number;
};

export function TrainersView({ initialTrainers }: { initialTrainers: Trainer[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleActive(id: string, value: boolean) {
    setBusyId(id);
    await fetch(`/api/trainers/${id}/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: value }),
    });
    setBusyId(null);
    router.refresh();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Trainers</h1>
          <p className="text-sm text-muted-foreground">{initialTrainers.length} trainers on record</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add Trainer
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {initialTrainers.map((t) => (
          <Card key={t.id} className="gap-0 p-5 shadow-none transition-colors hover:border-primary/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {initials(t.name)}
                </span>
                <div>
                  <div className="text-sm font-semibold">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.classes} assigned classes</div>
                </div>
              </div>
              {!t.isActive && <Badge variant="destructive">Inactive</Badge>}
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {t.specialties.map((s) => (
                <Badge key={s} variant="secondary" className="capitalize">{s}</Badge>
              ))}
              {t.specialties.length === 0 && (
                <span className="text-xs text-muted-foreground">No specialties listed</span>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5" strokeWidth={1.75} /> {t.phone ?? "No phone on file"}
              </div>
              <Button
                size="sm"
                variant="ghost"
                disabled={busyId === t.id}
                onClick={() => toggleActive(t.id, !t.isActive)}
              >
                {busyId === t.id ? "Working…" : t.isActive ? "Deactivate" : "Reactivate"}
              </Button>
            </div>
          </Card>
        ))}
        {initialTrainers.length === 0 && (
          <p className="col-span-full py-10 text-center text-sm text-muted-foreground">
            No trainers yet. Add your first one to get started.
          </p>
        )}
      </div>

      <AddTrainerDialog open={open} onOpenChange={setOpen} onCreated={() => router.refresh()} />
    </div>
  );
}

function AddTrainerDialog({
  open, onOpenChange, onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [specialties, setSpecialties] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!fullName || !email) {
      setError("Full name and email are required");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/trainers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, specialties, phone, email }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Something went wrong");
      return;
    }
    setFullName(""); setSpecialties(""); setPhone(""); setEmail("");
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add trainer</DialogTitle>
          <DialogDescription>Add a coach to the trainer roster.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">{error}</div>}
          <div className="space-y-1.5">
            <Label htmlFor="tname">Full name</Label>
            <Input id="tname" placeholder="Robel Assefa" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="spec">Specialties (comma separated)</Label>
            <Input id="spec" placeholder="HIIT, Spin, Conditioning" value={specialties} onChange={(e) => setSpecialties(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tphone">Phone</Label>
              <Input id="tphone" placeholder="+251 9.. ... ..." value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="temail">Email</Label>
              <Input id="temail" type="email" placeholder="name@gymflow.et" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Saving…" : "Save trainer"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}