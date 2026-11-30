import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type AccountOption = {
  id: number;
  username: string;
  email: string;
};

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: async (): Promise<AccountOption[]> => {
      const res = await fetch("http://127.0.0.1:8000/accounts/");
      if (!res.ok) throw new Error("Failed to load people");
      return res.json();
    },
  });
}

export function useAddBillMembers(billId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (accountIds: number[]) => {
      const res = await fetch(`http://127.0.0.1:8000/splitflow/${billId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account_ids: accountIds }),
      });
      if (!res.ok) throw new Error("Failed to add people");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billDetails", billId] });
      queryClient.invalidateQueries({ queryKey: ["settlement", billId] });
    },
  });
}
