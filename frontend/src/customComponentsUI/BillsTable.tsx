import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarDays, CheckCircle2, MapPin, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";

export type Bill = {
  id: number;
  title: string;
  created_by: string;
  created_on: string;
  is_closed: boolean;
  entries: string[];
  location: string;
  spend: number;
};

type BillsTableProps = {
  bills: Bill[];
  onAddBill: () => void;
  onDeleteBills: (ids: string[]) => void;
  onEditBill: (billId: string) => void;
  onToggleDone: (bill: Bill) => void;
};

export const BillsTable = ({ bills, onAddBill, onDeleteBills, onEditBill, onToggleDone }: BillsTableProps) => {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const filteredBills = bills.filter((bill) =>
    `${bill.title} ${bill.location} ${bill.created_by}`.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelection = (id: string) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  return (
    <section>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-xl font-bold">Your bills</h2><p className="text-sm text-slate-500">{filteredBills.length} {filteredBills.length === 1 ? "bill" : "bills"}</p></div>
        <div className="flex flex-wrap gap-2">
          {selectedIds.length === 1 && <Button variant="outline" size="sm" onClick={() => onEditBill(selectedIds[0])}><Pencil className="h-4 w-4" />Edit</Button>}
          {selectedIds.length > 0 && <Button variant="destructive" size="sm" onClick={() => { onDeleteBills(selectedIds); setSelectedIds([]); }}><Trash2 className="h-4 w-4" />Delete ({selectedIds.length})</Button>}
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={onAddBill}><Plus className="h-4 w-4" />Add bill</Button>
        </div>
      </div>

      <div className="relative mb-5 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input className="pl-9" placeholder="Search bills or locations..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      {filteredBills.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredBills.map((bill) => {
            const selected = selectedIds.includes(String(bill.id));
            return (
              <article key={bill.id} className={`group rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg ${selected ? "ring-2 ring-emerald-500" : "border-slate-200"}`}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <input aria-label={`Select ${bill.title}`} type="checkbox" checked={selected} onChange={() => toggleSelection(String(bill.id))} className="size-4 accent-emerald-600" />
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${bill.is_closed ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>{bill.is_closed ? "Done · Inactive" : "Active"}</span>
                </div>
                <Link to={`/bills/${bill.id}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                  <h3 className="truncate text-lg font-bold group-hover:text-emerald-700">{bill.title}</h3>
                  <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><MapPin className="h-4 w-4" /><span className="truncate">{bill.location || "No location"}</span></div>
                  <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4">
                    <div><p className="text-xs font-medium uppercase tracking-wide text-slate-400">Shared spend</p><p className="mt-1 text-xl font-bold">${Number(bill.spend || 0).toFixed(2)}</p></div>
                    <div className="text-right"><p className="text-sm text-slate-500">Open bill</p><div className="mt-1 flex items-center justify-end gap-1 text-xs text-slate-400"><CalendarDays className="h-3.5 w-3.5" />{bill.created_on}</div></div>
                  </div>
                </Link>
                <Button variant="outline" size="sm" className={`mt-4 w-full ${bill.is_closed ? "border-blue-200 text-blue-700 hover:bg-blue-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`} onClick={() => onToggleDone(bill)}>
                  {bill.is_closed ? <><RotateCcw className="h-4 w-4" />Reopen bill</> : <><CheckCircle2 className="h-4 w-4" />Mark as done</>}
                </Button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Search className="h-5 w-5" /></div>
          <h3 className="font-bold">{search ? "No bills match your search" : "No bills yet"}</h3>
          <p className="mt-2 text-sm text-slate-500">{search ? "Try another name or location." : "Create your first bill to start splitting expenses."}</p>
          {!search && <Button className="mt-5 bg-emerald-600 hover:bg-emerald-700" onClick={onAddBill}><Plus className="h-4 w-4" />Create bill</Button>}
        </div>
      )}
    </section>
  );
};
