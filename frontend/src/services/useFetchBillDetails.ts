export type BillEntry = {
  id: number;
  notes: string;
  amount: number;
  user_id: number;
  user: string;
  splits: Array<{ user_id: number; username: string; amount: number }>;
};

export type BillMember = {
  id: number;
  username: string;
  email: string;
};

export type BillDetail = {
  id: number;
  title: string;
  location: string;
  created_on: string;
  created_by: string;
  is_closed: boolean;
  spend: number;
  entries: BillEntry[];
  members: BillMember[];
};

export async function fetchBillDetails(billId: string): Promise<BillDetail> {
  const res = await fetch(`http://127.0.0.1:8000/splitflow/${billId}/bill-details`);
  if (!res.ok) throw new Error("Failed to fetch bill details");
  return res.json();
}

export function useFetchBillDetails(billId: string) {
  const { useQuery } = require("@tanstack/react-query") as typeof import("@tanstack/react-query");
  return useQuery({
    queryKey: ["billDetails", billId],
    queryFn: () => fetchBillDetails(billId),
    enabled: !!billId,
  });
}
