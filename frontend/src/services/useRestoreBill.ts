import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useRestoreBill(accountId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (billId: number) => {
      const response = await fetch(
        `http://127.0.0.1:8000/splitflow/${accountId}/${billId}/bill-restore`,
        { method: "POST", headers: { "Content-Type": "application/json" } }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Failed to restore bill");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tableData", accountId] });
      queryClient.invalidateQueries({ queryKey: ["deletedBills", accountId] });
    },
  });
}
