import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { RootState } from "../store/store";

export function useCreateBillEntry(billId: string) {
  const queryClient = useQueryClient();
  const accountId = useSelector((state: RootState) => state.authSlice.userId);

  return useMutation({
    mutationFn: async (payload: { notes: string; amount: number; participant_ids?: number[] }) => {
      const res = await fetch(`http://127.0.0.1:8000/splitflow/${billId}/bills/entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, account_id: accountId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || data?.detail || "Failed to create new bill entry");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billDetails", billId] });
      queryClient.invalidateQueries({ queryKey: ["settlement", billId] });
    },
    retry: false,
  });
}
