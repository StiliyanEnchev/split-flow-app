import { useQuery } from "@tanstack/react-query";

export type Settlement = {
  total: string;
  balances: Array<{ account_id: number; username: string; balance: string }>;
  settlements: Array<{ from_account_id: number; from: string; to_account_id: number; to: string; amount: string }>;
};

export function useSettlement(billId: string) {
  return useQuery({
    queryKey: ["settlement", billId],
    queryFn: async (): Promise<Settlement> => {
      const res = await fetch(`http://127.0.0.1:8000/splitflow/${billId}/settlement`);
      if (!res.ok) throw new Error("Failed to calculate settlement");
      return res.json();
    },
    enabled: !!billId,
  });
}
