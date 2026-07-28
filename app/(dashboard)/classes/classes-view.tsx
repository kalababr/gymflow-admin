"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

const WEEK_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const initials = (name: string) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

type GymClass = {
  id: string;
  name: string;
  day: string;
  start: string;
  end: string;
  capacity: number;
  trainer: string;
  booked: number;
  members: string[];
};

export function ClassesView({
  initialClasses,
  trainers,
}: {
  initialClasses: GymClass[];
  trainers: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<GymClass | null>(null);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Classes & Scheduling</h1>
          <p className="text-sm text-muted-foreground">Weekly recurring schedule</p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Class
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {WEEK_DAYS.filter((d) => d !== "Sunday").map((day) => {
          const dayClasses = initialClasses
            .filter((c) => c.day === day)
            .sort((a, b) => a.start.localeCompare(b.start));
          return (
            <Card key={day} className="gap-0 p-3 shadow-none">
              <div className="flex items-baseline justify-between px-1 pb-2">
                <h2 className="text-sm font-semibold">{day}</h2>
                <span className="text-xs text-muted-foreground">{dayClasses.length}</span>
              </div>
              <div className="space-y-2">
                {dayClasses.map((c) => {
                  const full = c.booked >= c.capacity;
                  const nearFull = c.booked / c.capacity > 0.8;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className="w-full rounded-md border border-border bg-surface p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium">{c.name}</span>
                        <Badge variant={full ? "destructive" : nearFull ? "secondary" : "default"}>
                          {c.booked}/{c.capacity}
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">{c.start} – {c.end}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">{c.trainer}</div>
                    </button>
                  );
                })}
                {dayClasses.length === 0 && (
                  <div className="rounded-md border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                    No classes
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <AddClassDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        trainers={trainers}
        onCreated={() => router.refresh()}
      />

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>
                  {selected.day} · {selected.start} – {selected.end} · {selected.trainer}
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm">
                <span className="text-muted-foreground">Booked</span>
                <span className="font-medium">{selected.booked} of {selected.capacity}</span>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-medium text-muted-foreground">Members booked</h3>
                <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
                  {selected.members.map((m, i) => (
                    <li key={i} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
                        {initials(m)}
                      </span>
                      <span className="text-sm">{m}</span>
                    </li>
                  ))}
                  {selected.members.length === 0 && (
                    <li className="px-4 py-6 text-center text-sm text-muted-foreground">No bookings yet.</li>
                  )}
                </ul>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AddClassDialog({
  open, onOpenChange, trainers, onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  trainers: { id: string; full_name: string }[];
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [trainerId, setTrainerId] = useState("");
  const [day, setDay] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [capacity, setCapacity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!name || !day || !start || !end) {
      setError("Class name, day, start, and end are required");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        trainerId: trainerId || null,
        dayOfWeek: WEEK_DAYS.indexOf(day),
        startTime: start,
        endTime: end,
        capacity: capacity ? Number(capacity) : 20,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Something went wrong");
      return;
    }
    setName(""); setTrainerId(""); setDay(""); setStart(""); setEnd(""); setCapacity("");
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add class</DialogTitle>
          <DialogDescription>Create a recurring weekly class slot.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">{error}</div>}
          <div className="space-y-1.5">
            <Label htmlFor="className">Class name</Label>
            <Input id="className" placeholder="Morning HIIT" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Trainer</Label>
              <Select value={trainerId} onValueChange={setTrainerId}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select trainer" /></SelectTrigger>
                <SelectContent>
                  {trainers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Day of week</Label>
              <Select value={day} onValueChange={setDay}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select day" /></SelectTrigger>
                <SelectContent>
                  {WEEK_DAYS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="start">Start</Label>
              <Input id="start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end">End</Label>
              <Input id="end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="capacity">Capacity</Label>
              <Input id="capacity" type="number" placeholder="18" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Saving…" : "Save class"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}