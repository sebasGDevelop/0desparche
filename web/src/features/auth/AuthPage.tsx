import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthForm } from "./AuthForm";

export function AuthPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = params.get("volver") ?? "/perfil";
  return (
    <main className="page" style={{ maxWidth: 520 }}>
      <h1 style={{ fontSize: "2.25rem", marginBottom: 20 }}>Tu cuenta</h1>
      <AuthForm initial={params.get("modo") === "entrar" ? "entrar" : "registro"} onDone={() => navigate(next, { replace: true })} />
    </main>
  );
}
