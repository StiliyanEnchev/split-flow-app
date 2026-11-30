import { useMutation } from "@tanstack/react-query";

type SignUpRequest = { username: string; email: string; password: string };

export function useSignUp() {
  return useMutation({
    mutationFn: async (payload: SignUpRequest) => {
      const res = await fetch("http://127.0.0.1:8000/accounts/create/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || data?.message || JSON.stringify(data));
      }
      return res.json();
    },
  });
}
