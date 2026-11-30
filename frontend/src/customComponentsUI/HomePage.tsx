import "./HomePage.css";
import { Bill, BillsTable } from "./BillsTable";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateNewBill } from "@/services/useCreateNewBill";
import { useDispatch, useSelector } from "react-redux";
import { useFetchTableData } from "@/services/useFetchTableData";
import { useDeleteBill } from "@/services/useDeleteBill";
import { useDeletedBills } from "@/services/useDeletedBills";
import { useRestoreBill } from "@/services/useRestoreBill";
import { setSelectedRowIds } from "@/store/TableData";
import { useQueryClient, useQueries } from "@tanstack/react-query";
import { useEditBill } from "@/services/useEditBill";
import { HandCoins, Loader2, Plus, ReceiptText, RotateCcw, WalletCards } from "lucide-react";

type SettlementSummary = {
  balances: Array<{ account_id: number; balance: string }>;
};

export const HomePage = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { tableData } = useSelector((state: any) => state.tableDataSlice);
  const accountId = useSelector((state: any) => state.authSlice.userId);

  const [bills, setBills] = useState<Bill[]>(tableData);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newBillName, setNewBillName] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [editBillName, setEditBillName] = useState("");
  const [editLocation, setEditLocation] = useState("");

  const { mutate: createBill, isPending: isCreating } = useCreateNewBill();
  const { mutate: deleteBill } = useDeleteBill(accountId);
  const { data: tableDataFetch, isFetching } = useFetchTableData(accountId);
  const { mutate: editBill, isPending: isEditing } = useEditBill();
  const { data: deletedBills = [], isFetching: isFetchingDeleted } = useDeletedBills(accountId);
  const restoreBill = useRestoreBill(accountId);

  useEffect(() => {
    if (!isFetching && tableDataFetch) setBills(tableDataFetch);
  }, [tableDataFetch, isFetching]);

  const activeBills = useMemo(() => bills.filter((bill) => !bill.is_closed), [bills]);
  const settlementQueries = useQueries({
    queries: activeBills.map((bill) => ({
      queryKey: ["settlement", String(bill.id)],
      queryFn: async (): Promise<SettlementSummary> => {
        const response = await fetch(`http://127.0.0.1:8000/splitflow/${bill.id}/settlement`);
        if (!response.ok) throw new Error("Could not load bill balances");
        return response.json();
      },
      enabled: !!accountId,
    })),
  });

  const { totalToReceive, totalToGive } = useMemo(() => settlementQueries.reduce((totals, query) => {
    const myBalance = query.data?.balances.find((balance) => balance.account_id === accountId);
    const balance = Number(myBalance?.balance ?? 0);
    totals.totalToReceive += Math.max(balance, 0);
    totals.totalToGive += Math.max(-balance, 0);
    return totals;
  }, { totalToReceive: 0, totalToGive: 0 }), [settlementQueries, accountId]);

  const handleAddBill = () => {
    if (!newBillName.trim()) return;
    createBill({ title: newBillName.trim(), location: newLocation.trim() || "Unknown" }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["tableData", accountId] });
        setNewBillName("");
        setNewLocation("");
        setIsAddOpen(false);
      },
    });
  };

  const handleDeleteBills = (ids: string[]) => {
    dispatch(setSelectedRowIds({ rowIds: ids }));
    deleteBill(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deletedBills", accountId] }),
      onSettled: () => dispatch(setSelectedRowIds({ rowIds: [] })),
    });
  };

  const handleOpenEditModal = (billId: string) => {
    const bill = bills.find((item) => item.id.toString() === billId);
    if (!bill) return;
    setEditingBillId(billId);
    setEditBillName(bill.title);
    setEditLocation(bill.location);
    setIsEditOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editingBillId || !editBillName.trim()) return;
    editBill({ bill_id: editingBillId, title: editBillName.trim(), location: editLocation.trim() || "Unknown" }, {
      onSuccess: () => {
        setIsEditOpen(false);
        setEditingBillId(null);
        queryClient.invalidateQueries({ queryKey: ["tableData", accountId] });
      },
    });
  };

  const handleToggleDone = (bill: Bill) => {
    editBill({ bill_id: String(bill.id), is_closed: !bill.is_closed }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tableData", accountId] }),
    });
  };

  const isLoadingTotals = activeBills.length > 0 && settlementQueries.some((query) => query.isPending || query.isFetching);

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold text-emerald-700">Your dashboard</p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome back</h1>
            <p className="mt-2 text-sm text-slate-500">Keep shared costs simple and everyone in the loop.</p>
          </div>
          <Button size="lg" className="bg-emerald-600 shadow-lg shadow-emerald-600/15 hover:bg-emerald-700" onClick={() => setIsAddOpen(true)}>
            <Plus className="h-5 w-5" /> New bill
          </Button>
        </header>

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><WalletCards className="h-5 w-5" /></div>
            <p className="text-sm text-slate-500">Total to receive</p>
            <p className="mt-1 text-2xl font-bold">{isLoadingTotals ? <span className="text-base text-slate-400">Calculating…</span> : `$${totalToReceive.toFixed(2)}`}</p>
            <p className="mt-1 text-xs text-slate-400">Your positive balances across active bills</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700"><HandCoins className="h-5 w-5" /></div>
            <p className="text-sm text-slate-500">Total to give</p>
            <p className="mt-1 text-2xl font-bold">{isLoadingTotals ? <span className="text-base text-slate-400">Calculating…</span> : `$${totalToGive.toFixed(2)}`}</p>
            <p className="mt-1 text-xs text-slate-400">Your amounts owed across active bills</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><ReceiptText className="h-5 w-5" /></div>
            <p className="text-sm text-slate-500">Active bills</p><p className="mt-1 text-2xl font-bold">{activeBills.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><ReceiptText className="h-5 w-5" /></div>
            <p className="text-sm text-slate-500">All bills</p><p className="mt-1 text-2xl font-bold">{bills.length}</p>
          </div>
        </section>

        {isFetching ? (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white"><Loader2 className="h-8 w-8 animate-spin text-emerald-600" /></div>
        ) : (
          <BillsTable bills={bills} onAddBill={() => setIsAddOpen(true)} onDeleteBills={handleDeleteBills} onEditBill={handleOpenEditModal} onToggleDone={handleToggleDone} />
        )}

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xl font-bold">Deleted bills</h2>
            <p className="text-sm text-slate-500">Bills moved out of your dashboard can be restored here.</p>
          </div>

          {isFetchingDeleted ? (
            <div className="flex h-32 items-center justify-center rounded-2xl border border-slate-200 bg-white"><Loader2 className="h-6 w-6 animate-spin text-slate-500" /></div>
          ) : deletedBills.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {deletedBills.map((bill) => (
                <article key={bill.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Deleted</span>
                    <p className="text-sm text-slate-400">${Number(bill.spend || 0).toFixed(2)}</p>
                  </div>
                  <h3 className="truncate text-lg font-bold">{bill.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{bill.location || "No location"}</p>
                  <Button variant="outline" className="mt-4 w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50" onClick={() => restoreBill.mutate(bill.id)} disabled={restoreBill.isPending}>
                    {restoreBill.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                    Restore bill
                  </Button>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">No deleted bills.</div>
          )}
        </section>
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create a new bill</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label htmlFor="bill-name">Bill name</Label><Input id="bill-name" placeholder="Weekend trip" value={newBillName} onChange={(event) => setNewBillName(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="bill-location">Location <span className="text-slate-400">(optional)</span></Label><Input id="bill-location" placeholder="Barcelona" value={newLocation} onChange={(event) => setNewLocation(event.target.value)} /></div>
            <Button className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={handleAddBill} disabled={!newBillName.trim() || isCreating}>{isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create bill</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit bill</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label htmlFor="edit-bill-name">Bill name</Label><Input id="edit-bill-name" value={editBillName} onChange={(event) => setEditBillName(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="edit-bill-location">Location</Label><Input id="edit-bill-location" value={editLocation} onChange={(event) => setEditLocation(event.target.value)} /></div>
            <Button className="w-full" onClick={handleSaveEdit} disabled={!editBillName.trim() || isEditing}>{isEditing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
};
