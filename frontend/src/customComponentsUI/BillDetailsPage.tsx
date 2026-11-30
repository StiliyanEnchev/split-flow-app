import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store/store";
import { useFetchBillDetails } from "@/services/useFetchBillDetails";
import { useSettlement } from "@/services/useSettlement";
import { useAccounts, useAddBillMembers } from "@/services/useBillMembers";
import { useCreateBillEntry } from "@/services/useCreateBillEntry";
import { useEditBillEntry } from "@/services/useEditBillEntry";
import { useDeleteBillEntry } from "@/services/useDeleteBillEntry";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Trash2, Pencil, Loader2, Users, ReceiptText, MapPin, CheckCircle2, ArrowRight } from "lucide-react";

function PageError({ message }: { message: string }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f6f8f7] p-6"><div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center"><h1 className="font-bold">Unable to load bill</h1><p className="mt-2 text-sm text-slate-600">{message}</p><Button asChild className="mt-5"><Link to="/home">Back to bills</Link></Button></div></main>;
}

export const BillDetailsPage = () => {
  const { billId = "" } = useParams();
  const accountId = useSelector((state: RootState) => state.authSlice.userId);
  const { data: bill, isPending, isError, error } = useFetchBillDetails(billId);
  const { data: settlement } = useSettlement(billId);
  const { data: accounts = [] } = useAccounts();
  const addMembers = useAddBillMembers(billId);
  const createEntry = useCreateBillEntry(billId);
  const editEntry = useEditBillEntry(billId);
  const deleteEntry = useDeleteBillEntry(billId);

  const [entryOpen, setEntryOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [amount, setAmount] = useState("");
  const [participantIds, setParticipantIds] = useState<number[]>([]);
  const [membersOpen, setMembersOpen] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);

  if (isPending) return <div className="flex min-h-screen items-center justify-center bg-[#f6f8f7]"><Loader2 className="h-9 w-9 animate-spin text-emerald-600" /></div>;
  if (isError) return <PageError message={error instanceof Error ? error.message : "Could not load bill."} />;
  if (!bill) return <PageError message="Bill not found." />;

  const openNewEntry = () => { setEditingId(null); setNotes(""); setAmount(""); setParticipantIds(bill.members.map((member) => member.id)); setEntryOpen(true); };
  const openEditEntry = (entry: NonNullable<typeof bill>["entries"][number]) => { setEditingId(entry.id); setNotes(entry.notes || ""); setAmount(String(entry.amount)); setParticipantIds(entry.splits.map((split) => split.user_id)); setEntryOpen(true); };
  const saveEntry = () => { const parsedAmount = Number(amount); if (!parsedAmount || parsedAmount <= 0 || participantIds.length === 0) return; if (editingId) editEntry.mutate({ entry_id: String(editingId), amount: parsedAmount, notes, participant_ids: participantIds }, { onSuccess: () => setEntryOpen(false) }); else createEntry.mutate({ amount: parsedAmount, notes, participant_ids: participantIds }, { onSuccess: () => setEntryOpen(false) }); };
  const toggleParticipant = (id: number) => setParticipantIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const openMembers = () => { setSelectedMembers(bill.members.map((member) => member.id)); setMembersOpen(true); };
  const toggleMember = (id: number) => setSelectedMembers((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);

  return (
    <main className="min-h-screen bg-[#f6f8f7] p-4 text-slate-950 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between gap-3"><Button asChild variant="outline" className="bg-white"><Link to="/home"><ArrowLeft className="mr-2 h-4 w-4" />My bills</Link></Button><Button variant="outline" onClick={openMembers}><Users className="mr-2 h-4 w-4" />Manage people</Button></div>

        <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="mb-2 text-sm font-semibold text-emerald-700">Shared bill</p><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{bill.title}</h1><p className="mt-2 flex items-center gap-2 text-slate-500"><MapPin className="h-4 w-4" />{bill.location || "No location"}</p></div>
            <div className="text-left sm:text-right"><p className="text-sm text-slate-500">Total spend</p><p className="text-4xl font-bold tracking-tight">${Number(bill.spend ?? settlement?.total ?? 0).toFixed(2)}</p></div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="border-slate-200 lg:col-span-2">
            <CardHeader className="px-6 pt-6 pb-3 sm:px-7 sm:pt-7"><CardTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5 text-emerald-700" />How everyone stands</CardTitle></CardHeader>
            <CardContent className="px-6 pb-6 sm:px-7 sm:pb-7">
              <div className="space-y-3">{settlement?.balances.map((balance) => <div key={balance.account_id} className="flex items-center justify-between rounded-xl bg-slate-50 p-4"><div className="flex items-center gap-3"><div className="flex size-9 items-center justify-center rounded-full border bg-white text-sm font-bold">{balance.username.slice(0, 1).toUpperCase()}</div><div><p className="font-semibold">{balance.username}</p><p className="text-xs text-slate-500">{Number(balance.balance) >= 0 ? "should receive" : "needs to pay"}</p></div></div><strong className={Number(balance.balance) >= 0 ? "text-emerald-700" : "text-rose-600"}>{Number(balance.balance) >= 0 ? "+" : "−"}${Math.abs(Number(balance.balance)).toFixed(2)}</strong></div>)}</div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 lg:col-span-3">
            <CardHeader className="px-6 pt-6 pb-3 sm:px-7 sm:pt-7"><CardTitle>Settle up</CardTitle></CardHeader>
            <CardContent className="px-6 pb-6 sm:px-7 sm:pb-7">{settlement?.settlements.length ? <div className="space-y-3">{settlement.settlements.map((transfer, index) => <div key={`${transfer.from_account_id}-${transfer.to_account_id}-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"><div className="flex min-w-0 items-center gap-3"><div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-sm font-bold text-rose-700">{transfer.from.slice(0, 1).toUpperCase()}</div><div className="min-w-0"><p className="truncate font-semibold">{transfer.from}</p><p className="flex items-center gap-1 text-xs text-slate-500">pays <ArrowRight className="h-3 w-3" /> {transfer.to}</p></div></div><strong className="shrink-0 text-lg">${transfer.amount}</strong></div>)}</div> : <div className="flex flex-col items-center py-8 text-center"><div className="mb-3 flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 className="h-6 w-6" /></div><p className="font-semibold">Everyone is settled up</p><p className="mt-1 text-sm text-slate-500">There are no payments to make right now.</p></div>}</CardContent>
          </Card>
        </div>

        <Card className="border-slate-200">
          <CardHeader className="flex-row items-center justify-between px-6 pt-6 pb-3 sm:px-7 sm:pt-7"><div><CardTitle>Expenses</CardTitle><p className="mt-1 text-sm text-slate-500">{bill.entries.length} {bill.entries.length === 1 ? "expense" : "expenses"} · {bill.members.length} people</p></div><Button className="bg-emerald-600 hover:bg-emerald-700" onClick={openNewEntry}><Plus className="mr-2 h-4 w-4" />Add expense</Button></CardHeader>
          <CardContent className="px-6 pb-6 sm:px-7 sm:pb-7">{bill.entries.length ? <div className="divide-y divide-slate-100">{bill.entries.map((entry) => <div key={entry.id} className="flex flex-col gap-4 py-5 first:pt-2 last:pb-2 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="font-semibold">{entry.notes || "Expense"}</p><p className="mt-1 text-sm text-slate-500">Paid by <strong className="text-slate-700">{entry.user}</strong><span className="mx-2">·</span>{entry.splits.length ? `Split between ${entry.splits.map((split) => `${split.username} ($${Number(split.amount).toFixed(2)})`).join(", ")}` : "Shared by everyone"}</p></div><div className="flex shrink-0 items-center gap-2"><strong className="mr-2 text-lg">${Number(entry.amount).toFixed(2)}</strong>{entry.user_id === accountId && <><Button variant="ghost" size="icon" aria-label="Edit expense" onClick={() => openEditEntry(entry)}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label="Delete expense" onClick={() => deleteEntry.mutate(String(entry.id))}><Trash2 className="h-4 w-4 text-rose-600" /></Button></>}</div></div>)}</div> : <div className="flex flex-col items-center py-10 text-center"><div className="mb-3 flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><ReceiptText className="h-6 w-6" /></div><p className="font-semibold">No expenses yet</p><p className="mt-1 text-sm text-slate-500">Add the first expense to start splitting costs.</p></div>}</CardContent>
        </Card>
      </div>

      <Dialog open={entryOpen} onOpenChange={setEntryOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{editingId ? "Edit expense" : "Add expense"}</DialogTitle></DialogHeader><div className="space-y-5"><div className="space-y-2"><Label htmlFor="expense-notes">Description</Label><Input id="expense-notes" placeholder="Dinner, taxi, hotel..." value={notes} onChange={(event) => setNotes(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="expense-amount">Amount</Label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span><Input id="expense-amount" className="pl-7" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></div></div><div><Label>Split between</Label><div className="mt-2 grid gap-2 sm:grid-cols-2">{bill.members.map((member) => <label key={member.id} className="flex items-center gap-2 rounded-lg border p-3"><input type="checkbox" checked={participantIds.includes(member.id)} onChange={() => toggleParticipant(member.id)} />{member.username}</label>)}</div></div></div><DialogFooter><Button onClick={saveEntry} disabled={createEntry.isPending || editEntry.isPending || !amount || participantIds.length === 0}>{createEntry.isPending || editEntry.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{editingId ? "Save changes" : "Add expense"}</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={membersOpen} onOpenChange={setMembersOpen}><DialogContent><DialogHeader><DialogTitle>People on this bill</DialogTitle></DialogHeader><div className="grid gap-2">{accounts.map((account) => <label key={account.id} className="flex items-center gap-2 rounded-lg border p-3"><input type="checkbox" checked={selectedMembers.includes(account.id)} onChange={() => toggleMember(account.id)} />{account.username}</label>)}</div><DialogFooter><Button onClick={() => addMembers.mutate(selectedMembers, { onSuccess: () => setMembersOpen(false) })} disabled={addMembers.isPending}>{addMembers.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Save people</Button></DialogFooter></DialogContent></Dialog>
    </main>
  );
};
