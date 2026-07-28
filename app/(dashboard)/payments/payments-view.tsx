"use client";

import { useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

const formatETB = (amount: number) =>
  `ETB ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

const methodLabel: Record<string, string> = { cbe: "CBE", telebirr: "Telebirr", cash: "Cash", other: "Other" };
const methodVariant: Record<string, "default" | "secondary" | "outline"> = {
  cbe: "default", telebirr: "secondary", cash: "outline", other: "outline",
};

type PaymentRow = {
  id: string;
  amount: number;
  method: string;
  paid_at: string;
  notes: string | null;
  profiles: { full_name: string } | { full_name: string }[] | null;
  recorded_by_profile: { full_name: string } | { full_name: string }[] | null;
};

function name(v: PaymentRow["profiles"]) {
  return Array.isArray(v) ? v[0]?.full_name : v?.full_name;
}

export function PaymentsView({
  initialPayments,
  members,
}: {
  initialPayments: PaymentRow[];
  members: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [method, setMethod] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState(false);

  const rows = useMemo(
    () =>
      initialPayments.filter((p) => {
        const date = p.paid_at.split("T")[0];
        return (
          (method === "all" || p.method === method) &&
          (!from || date >= from) &&
          (!to || date <= to)
        );
      }),
    [initialPayments, method, from, to]
  );

  const total = rows.reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Payments</h1>
          <p className="text-sm text-muted-foreground">{rows.length} records · {formatETB(total)} total</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Log Payment
        </Button>
      </div>

      <Card className="gap-0 overflow-hidden p-0 shadow-none">
        <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
          <div className="space-y-1.5">
            <Label htmlFor="from" className="text-xs text-muted-foreground">From</Label>
            <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to" className="text-xs text-muted-foreground">To</Label>
            <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Method</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All methods</SelectItem>
                <SelectItem value="cbe">CBE</SelectItem>
                <SelectItem value="telebirr">Telebirr</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => { setFrom(""); setTo(""); setMethod("all"); }}>
            Clear filters
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Member</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Recorded by</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{name(p.profiles) ?? "—"}</TableCell>
                <TableCell className="font-medium">{formatETB(Number(p.amount))}</TableCell>
                <TableCell>
                  <Badge variant={methodVariant[p.method] ?? "outline"}>{methodLabel[p.method] ?? p.method}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{new Date(p.paid_at).toLocaleDateString()}</TableCell>
                <TableCell className="text-right text-muted-foreground">{name(p.recorded_by_profile) ?? "—"}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  No payments in this range.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <LogPaymentDialog open={open} onOpenChange={setOpen} members={members} onSaved={() => router.refresh()} />
    </div>
  );
}

function LogPaymentDialog({
  open, onOpenChange, members, onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  members: { id: string; full_name: string }[];
  onSaved: () => void;
}) {
  const [memberId, setMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!memberId || !amount || !method) {
      setError("Member, amount, and method are required");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId, amount: Number(amount), method, notes }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Something went wrong");
      return;
    }
    setMemberId(""); setAmount(""); setMethod(""); setNotes("");
    onOpenChange(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log payment</DialogTitle>
          <DialogDescription>Record a membership payment in ETB.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">{error}</div>}
          <div className="space-y-1.5">
            <Label>Member</Label>
            <Select value={memberId} onValueChange={setMemberId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select member" /></SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount (ETB)</Label>
              <Input id="amount" type="number" placeholder="1400" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select method" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cbe">CBE</SelectItem>
                  <SelectItem value="telebirr">Telebirr</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" placeholder="Transaction reference, partial payment, etc." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Saving…" : "Save payment"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}