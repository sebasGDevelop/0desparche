import { useSession } from "@/app/session";
import { Sheet } from "@/ui/Sheet";
import { AuthForm } from "./AuthForm";

export function AuthSheet() {
  const { authRequest, closeAuth } = useSession();
  return (
    <Sheet open={!!authRequest} title={authRequest?.reason ?? "Entra a tu cuenta"} onClose={closeAuth}>
      <AuthForm
        onDone={() => {
          const then = authRequest?.then;
          closeAuth();
          then?.();
        }}
      />
    </Sheet>
  );
}
