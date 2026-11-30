import { useQuery } from "@tanstack/react-query";

export type DeletedBill = {
  id: number;
  title: string;
  created_on: string;
  is_closed: boolean;
  location: string;
  spend: number;
  created_by: string;
};

export function useDeletedBills(accountId: number) {
  return useQuery({
    queryKey: ["deletedBills", accountId],
    queryFn: async (): Promise<DeletedBill[]> => {
      const response = await fetch(`http://127.0.0.1:8000/splitflow/${accountId}/bills-deleted`);
      if (!response.ok) throw new Error("Failed to fetch deleted bills");
      return response.json();
    },
    enabled: !!accountId,
  });
}
