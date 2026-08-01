"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/client";

const initials = (name: string) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

const formatETB = (amount: number) =>
  `ETB ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  expired: "destructive",
  frozen: "secondary",
};

type MembershipRaw = {
  status: string;
  end_date: string;
  start_date: string;
  membership_plans: { name: string } | { name: string }[] | null;
};

type MemberRow = {
  id: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  telegram_id: number | null;
  telegram_link_code: string | null;
  memberships: MembershipRaw[];
};

type Plan = { id: string; name: string; price: number; duration_days: number };

function planName(m?: MembershipRaw) {
  if (!m) return undefined;
  return Array.isArray(m.membership_plans) ? m.membership_plans[0]?.name : m.membership_plans?.name;
}

export function MembersView({
  initialMembers,
  plans,
}: {
  initialMembers: MemberRow[];
  plans: Plan[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<MemberRow | null>(null);
  const [payments, setPayments] = useState<{ id: string; amount: number; method: string; paid_at: string }[]>([]);
  const [attendance, setAttendance] = useState<{ id: string; checked_in_at: string }[]>([]);

  const rows = useMemo(
    () =>
      initialMembers.filter((m) => {
        const q = query.trim().toLowerCase();
        const matchQ = !q || m.full_name.toLowerCase().includes(q) || (m.phone ?? "").includes(q);
        const membership = m.memberships?.[0];
        return matchQ && (status === "all" || membership?.status === status);
      }),
    [initialMembers, query, status]
  );

  async function openMember(m: MemberRow) {
    setSelected(m);
    const supabase = createClient();
    const [{ data: p }, { data: a }] = await Promise.all([
      supabase.from("payments").select("id, amount, method, paid_at").eq("member_id", m.id).order("paid_at", { ascending: false }),
      supabase.from("attendance").select("id, checked_in_at").eq("member_id", m.id).order("checked_in_at", { ascending: false }).limit(10),
    ]);
    setPayments(p ?? []);
    setAttendance(a ?? []);
  }

  const selectedMembership = selected?.memberships?.[0];
  const daysLeft = selectedMembership
    ? Math.ceil((new Date(selectedMembership.end_date).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Members</h1>
          <p className="text-sm text-muted-foreground">{initialMembers.length} registered members</p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Member
        </Button>
      </div>

      <Card className="gap-0 overflow-hidden p-0 shadow-none">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or phone"
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="frozen">Frozen</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Join date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((m) => {
              const membership = m.memberships?.[0];
              return (
                <TableRow key={m.id} className="cursor-pointer" onClick={() => openMember(m)}>
                  <TableCell className="font-medium">{m.full_name}</TableCell>
                  <TableCell className="text-muted-foreground">{m.phone ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{planName(membership) ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[membership?.status ?? "secondary"]}>
                      {membership?.status ?? "inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {new Date(m.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  No members match your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <AddMemberDialog open={addOpen} onOpenChange={setAddOpen} plans={plans} onCreated={() => router.refresh()} />

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto overflow-x-hidden sm:max-w-xl">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                    {initials(selected.full_name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-base">{selected.full_name}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {selected.phone ?? "No phone on file"}
                    </span>
                  </span>
                </SheetTitle>
              </SheetHeader>

              <div className="px-4 pb-6">
                <Tabs defaultValue="overview">
                  <TabsList className="w-full">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="payments">Payment History</TabsTrigger>
                    <TabsTrigger value="attendance">Attendance</TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="mt-4 space-y-3">
                    <Row label="Status">
                      <Badge variant={statusVariant[selectedMembership?.status ?? "secondary"]}>
                        {selectedMembership?.status ?? "inactive"}
                      </Badge>
                    </Row>
                    <Row label="Plan" value={planName(selectedMembership) ?? "—"} />
                    <Row label="Joined" value={new Date(selected.created_at).toLocaleDateString()} />
                    <Row label="Expires" value={selectedMembership?.end_date ?? "—"} />
                    <Row label="Days left" value={daysLeft !== null ? (daysLeft > 0 ? `${daysLeft} days` : "Expired") : "—"} />
                    <TelegramLinkRow member={selected} />
                  </TabsContent>

                  <TabsContent value="payments" className="mt-4">
                    <div className="w-full overflow-x-auto rounded-md border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead>Date</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Method</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {payments.map((p) => (
                            <TableRow key={p.id}>
                              <TableCell className="text-muted-foreground">
                                {new Date(p.paid_at).toLocaleDateString()}
                              </TableCell>
                              <TableCell className="font-medium">{formatETB(Number(p.amount))}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{p.method}</Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                          {payments.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                              <TableCell colSpan={3} className="py-8 text-center text-sm text-muted-foreground">
                                No payments recorded.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  <TabsContent value="attendance" className="mt-4">
                    <div className="w-full overflow-x-auto rounded-md border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead>Date</TableHead>
                            <TableHead>Time</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {attendance.map((a) => (
                            <TableRow key={a.id}>
                              <TableCell className="text-muted-foreground">
                                {new Date(a.checked_in_at).toLocaleDateString()}
                              </TableCell>
                              <TableCell className="font-medium">
                                {new Date(a.checked_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </TableCell>
                            </TableRow>
                          ))}
                          {attendance.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                              <TableCell colSpan={2} className="py-8 text-center text-sm text-muted-foreground">
                                No check-ins yet.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Row({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{children ?? value}</span>
    </div>
  );
}

function TelegramLinkRow({ member }: { member: MemberRow }) {
  if(member.telegram_id) {
    return (
      <div className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm">
        <span className="text-muted-foreground">Telegram</span>
        <Badge variant="default">Linked</Badge>
      </div>
    );
  }
    return (
      <div className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm">
        <span className="text-muted-foreground">Telegram</span>
        <code className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
          {member.telegram_link_code ?? "—"}
        </code>
      </div>
    );
}

function AddMemberDialog({
  open, onOpenChange, plans, onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plans: Plan[];
  onCreated: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [planId, setPlanId] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!fullName || !planId) {
      setError("Full name and plan are required");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, phone, planId, startDate }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong");
      return;
    }
    setFullName("");
    setPhone("");
    setPlanId("");
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add member</DialogTitle>
          <DialogDescription>Register a new member.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && (
            <div className="text-sm bg-destructive/10 text-destructive rounded-md px-3 py-2">{error}</div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" placeholder="Abebe Kebede" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" placeholder="+251 9.. ... ..." value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Plan</Label>
              <Select value={planId} onValueChange={setPlanId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select plan" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} — {formatETB(p.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Start date</Label>
              <Input id="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Saving…" : "Save member"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}