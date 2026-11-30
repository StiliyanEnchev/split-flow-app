import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { RootState } from "../store/store";

export function useEditBillEntry(billId: string) {
  const queryClient = useQueryClient();
  const accountId = useSelector((state: RootState) => state.authSlice.userId);

  return useMutation({
    mutationFn: async (payload: { entry_id: string; notes: string; amount: number; participant_ids?: number[] }) => {
      const res = await fetch(`http://127.0.0.1:8000/splitflow/${payload.entry_id}/bill-entries/edit`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: payload.notes, amount: payload.amount, participant_ids: payload.participant_ids, account_id: accountId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail || data?.error || "The bill entry edit failed");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billDetails", billId] });
      queryClient.invalidateQueries({ queryKey: ["settlement", billId] });
    },
  });
}
