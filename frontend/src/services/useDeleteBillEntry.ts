import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { RootState } from "../store/store";

export function useDeleteBillEntry(billId: string) {
  const queryClient = useQueryClient();
  const accountId = useSelector((state: RootState) => state.authSlice.userId);

  return useMutation({
    mutationFn: async (entryId: string) => {
      const res = await fetch(`http://127.0.0.1:8000/splitflow/${entryId}/bill-entries/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account_id: accountId }),
      });
      if (res.status === 204) return null;
      if (!res.ok) throw new Error("Failed to delete bill entry");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billDetails", billId] });
      queryClient.invalidateQueries({ queryKey: ["settlement", billId] });
    },
  });
}
