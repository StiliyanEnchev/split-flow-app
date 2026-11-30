import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setLogin } from "@/store/AuthSlice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import appIcon from "@/assets/split.svg";
import { useSignUp } from "@/services/useSignUp";
import { Loader2 } from "lucide-react";

export default function SignUp() {
  const id = useId();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { mutate: signUp, isPending, error } = useSignUp();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    signUp({ username, email, password }, {
      onSuccess: (response) => {
        dispatch(setLogin({ email, userId: response.id }));
        navigate("/home", { replace: true });
      },
    });
  }

  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="brand">Sign up</Button></DialogTrigger>
      <DialogContent>
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-11 items-center justify-center rounded-full border"><img src={appIcon} alt="app icon" className="h-5 w-5" /></div>
          <DialogHeader><DialogTitle>Join SplitFlow</DialogTitle><DialogDescription>We just need a few details to get you started.</DialogDescription></DialogHeader>
        </div>
        {error instanceof Error && <p className="rounded border border-red-300 bg-red-50 p-2 text-center text-red-700">{error.message}</p>}
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div><Label htmlFor={`${id}-name`}>Username</Label><Input id={`${id}-name`} required value={username} onChange={(event) => setUsername(event.target.value)} /></div>
            <div><Label htmlFor={`${id}-email`}>Email</Label><Input id={`${id}-email`} type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
            <div><Label htmlFor={`${id}-password`}>Password</Label><Input id={`${id}-password`} type="password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isPending ? "Creating account..." : "Sign up"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
