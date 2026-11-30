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
import { ArrowLeft, Plus, Trash2, Pencil, Loader2, Users, ReceiptText } from "lucide-react";

function PageError({ message }: { message: string }) {
  return <div className="p-8 text-red-700">{message}</div>;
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

  if (isPending) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-10 w-10 animate-spin" /></div>;
  if (isError) return <PageError message={error instanceof Error ? error.message : "Could not load bill."} />;
  if (!bill) return <PageError message="Bill not found." />;

  const openNewEntry = () => {
    setEditingId(null);
    setNotes("");
    setAmount("");
    setParticipantIds(bill.members.map((member) => member.id));
    setEntryOpen(true);
  };

  const openEditEntry = (entry: NonNullable<typeof bill>["entries"][number]) => {
    setEditingId(entry.id);
    setNotes(entry.notes || "");
    setAmount(String(entry.amount));
    setParticipantIds(entry.splits.length ? entry.splits.map((split) => split.user_id) : bill.members.map((member) => member.id));
    setEntryOpen(true);
  };

  const saveEntry = () => {
    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount <= 0 || participantIds.length === 0) return;

    if (editingId) {
      editEntry.mutate({ entry_id: String(editingId), notes, amount: parsedAmount, participant_ids: participantIds }, {
        onSuccess: () => setEntryOpen(false),
      });
    } else {
      createEntry.mutate({ notes, amount: parsedAmount, participant_ids: participantIds }, {
        onSuccess: () => setEntryOpen(false),
      });
    }
  };

  const toggleParticipant = (id: number) => {
    setParticipantIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  const openMembers = () => {
    setSelectedMembers(bill.members.map((member) => member.id));
    setMembersOpen(true);
  };

  const toggleMember = (id: number) => {
    setSelectedMembers((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  const saveMembers = () => {
    addMembers.mutate(selectedMembers, { onSuccess: () => setMembersOpen(false) });
  };

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button asChild variant="outline"><Link to="/home"><ArrowLeft className="mr-2 h-4 w-4" />Back</Link></Button>
          <Button variant="outline" onClick={openMembers}><Users className="mr-2 h-4 w-4" />People</Button>
        </div>

        <div>
          <h1 className="text-3xl font-bold">{bill.title}</h1>
          <p className="text-slate-500">{bill.location}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5" />Bill summary</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between"><span>Total</span><strong>${Number(bill.spend ?? settlement?.total ?? 0).toFixed(2)}</strong></div>
              <div className="flex justify-between"><span>People</span><strong>{bill.members.length}</strong></div>
              <div className="flex justify-between"><span>Expenses</span><strong>{bill.entries.length}</strong></div>
              <div className="pt-3 border-t">
                <p className="mb-2 font-medium">Balances</p>
                {settlement?.balances.map((balance) => (
                  <div key={balance.account_id} className="flex justify-between text-sm">
                    <span>{balance.username}</span>
                    <span className={Number(balance.balance) >= 0 ? "text-green-700" : "text-red-700"}>${balance.balance}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between"><CardTitle>Who owes whom</CardTitle></CardHeader>
            <CardContent>
              {settlement?.settlements.length ? (
                <div className="space-y-2">
                  {settlement.settlements.map((transfer, index) => (
                    <div key={`${transfer.from_account_id}-${transfer.to_account_id}-${index}`} className="rounded-lg border p-3 text-sm">
                      <strong>{transfer.from}</strong> pays <strong>{transfer.to}</strong> <strong>${transfer.amount}</strong>
                    </div>
                  ))}
                </div>
              ) : <p className="text-slate-500">Everyone is settled.</p>}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Expenses</CardTitle>
            <Button onClick={openNewEntry}><Plus className="mr-2 h-4 w-4" />Add expense</Button>
          </CardHeader>
          <CardContent>
            {bill.entries.length ? (
              <div className="space-y-3">
                {bill.entries.map((entry) => (
                  <div key={entry.id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium">{entry.notes || "Expense"}</p>
                      <p className="text-sm text-slate-500">Paid by {entry.user} · Shared by {entry.splits.map((split) => split.username).join(", ") || "everyone"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <strong>${Number(entry.amount).toFixed(2)}</strong>
                      {entry.user_id === accountId && <Button variant="ghost" size="icon" aria-label="Edit expense" onClick={() => openEditEntry(entry)}><Pencil className="h-4 w-4" /></Button>}
                      {entry.user_id === accountId && <Button variant="ghost" size="icon" aria-label="Delete expense" onClick={() => deleteEntry.mutate(String(entry.id))}><Trash2 className="h-4 w-4 text-red-600" /></Button>}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="py-8 text-center text-slate-500">No expenses yet.</p>}
          </CardContent>
        </Card>
      </div>

      <Dialog open={entryOpen} onOpenChange={setEntryOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingId ? "Edit expense" : "Add expense"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label htmlFor="expense-notes">Description</Label><Input id="expense-notes" value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
            <div><Label htmlFor="expense-amount">Amount</Label><Input id="expense-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></div>
            <div>
              <Label>Split between</Label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {bill.members.map((member) => (
                  <label key={member.id} className="flex cursor-pointer items-center gap-2 rounded border p-2">
                    <input type="checkbox" checked={participantIds.includes(member.id)} onChange={() => toggleParticipant(member.id)} />
                    {member.username}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEntryOpen(false)}>Cancel</Button>
            <Button onClick={saveEntry} disabled={createEntry.isPending || editEntry.isPending || participantIds.length === 0}>Save expense</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={membersOpen} onOpenChange={setMembersOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add or remove people</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            {accounts.map((account) => (
              <label key={account.id} className="flex cursor-pointer items-center gap-2 rounded border p-2">
                <input type="checkbox" checked={selectedMembers.includes(account.id)} onChange={() => toggleMember(account.id)} />
                <span><strong>{account.username}</strong><span className="block text-sm text-slate-500">{account.email}</span></span>
              </label>
            ))}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setMembersOpen(false)}>Cancel</Button><Button onClick={saveMembers} disabled={addMembers.isPending}>Save people</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
};
