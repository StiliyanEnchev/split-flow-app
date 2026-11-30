import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { RootState } from "../store/store";

type EditRequest = {
  bill_id: string;
  title?: string;
  location?: string;
  is_closed?: boolean;
};

type EditResponse = {
  id: number;
  title: string;
  location: string;
  is_closed: boolean;
};

export function useEditBill() {
  const queryClient = useQueryClient();
  const accountId = useSelector((state: RootState) => state.authSlice.userId);

  return useMutation({
    mutationFn: async ({ bill_id, title, location, is_closed }: EditRequest): Promise<EditResponse> => {
      const updates: { title?: string; location?: string; is_closed?: boolean } = {};
      if (title !== undefined) updates.title = title;
      if (location !== undefined) updates.location = location;
      if (is_closed !== undefined) updates.is_closed = is_closed;

      const res = await fetch(`http://127.0.0.1:8000/splitflow/${bill_id}/bill-edit`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      if (!res.ok) {
        let msg = "The bill edit failed";
        try {
          const data = await res.json();
          msg = data.error || data.message || JSON.stringify(data);
        } catch {
          msg = await res.text();
        }
        throw new Error(msg);
      }

      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tableData", accountId] });
      queryClient.invalidateQueries({ queryKey: ["billDetails", variables.bill_id] });
    },
    retry: false,
  });
}
