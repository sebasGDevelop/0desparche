import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, Gift, Heart, LogOut, Share2, ShieldCheck, Store, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { keys, useFavorites, usePlans, useRewards } from "@/app/queries";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api, ApiError } from "@/data";
import { firstName } from "@/domain/format";
import { AuthForm } from "@/features/auth/AuthForm";
import { Button } from "@/ui/Button";
import { Confirm } from "@/ui/Confirm";
import { Disclosure } from "@/ui/Disclosure";
import { PlanCard } from "@/ui/PlanCard";
import { MASCOT } from "@/ui/props3d";
import styles from "./ProfilePage.module.css";

export function ProfilePage() {
  const { user, signOut, refresh } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const client = useQueryClient();
  const rewards = useRewards();
  const favorites = useFavorites();
  const plans = usePlans();
  const [erasing, setErasing] = useState(false);

  const redeem = useMutation({
    mutationFn: (key: string) => api.redeem(key),
    onSuccess: (data) => {
      client.setQueryData(keys.rewards, data);
      refresh();
      toast.show("Listo, tu cupón ya está disponible al reservar");
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : "No pudimos canjear", "error"),
  });

  const erase = useMutation({
    mutationFn: () => api.erase(),
    onSuccess: () => {
      signOut();
      toast.show("Borramos tu cuenta y tus datos personales");
      navigate("/");
    },
  });

  if (!user)
    return (
      <main className="page" style={{ maxWidth: 520 }}>
        <h1 style={{ fontSize: "2.25rem", marginBottom: 20 }}>Tu perfil</h1>
        <AuthForm />
        <Link to="/aliado" className={styles.partnerLink}>
          <Store size={18} aria-hidden />
          Soy aliado
        </Link>
      </main>
    );

  if (user.role === "partner") return <Navigate to="/aliado" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;

  const points = rewards.data?.points ?? user.points;
  const catalog = rewards.data?.catalog ?? [];
  const next = catalog.find((r) => r.points > points) ?? catalog[catalog.length - 1];
  const progress = next ? Math.min(100, Math.round((points / next.points) * 100)) : 100;
  const favoritePlans = (plans.data ?? []).filter((p) => favorites.data?.includes(p.id));
  const coupons = rewards.data?.coupons ?? [];
  const ready = catalog.filter((r) => r.points <= points).length;
  const inviteText = `Te invito a 0desparche, la app para encontrar planes distintos en Bogotá. Usa mi código ${user.referral_code} al crear tu cuenta y los dos ganamos 50 puntos.`;

  async function invite() {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "0desparche", text: inviteText, url });
        api.track("compartir", { tipo: "referido" });
      } catch {
        return;
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${inviteText} ${url}`);
      toast.show("Copiamos tu invitación, pégala en el chat");
    } catch {
      toast.show("No pudimos copiar la invitación", "error");
    }
  }

  async function download() {
    const data = await api.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mis-datos-0desparche.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className={`page ${styles.page}`}>
      <header className={styles.head}>
        <span className={styles.avatar} aria-hidden>
          {user.name.charAt(0)}
        </span>
        <div>
          <h1>Hola, {firstName(user.name)}</h1>
        </div>
      </header>

      <section className={styles.points} aria-labelledby="puntos">
        <div className={styles.pointsTop}>
          <div>
            <h2 id="puntos" className="sr-only">
              Tus puntos
            </h2>
            <p className={styles.big}>
              {points} <span>pts</span>
            </p>
            {next && points < next.points ? (
              <p>
                Te faltan <strong>{next.points - points} pts</strong> para {next.title.toLowerCase()}
              </p>
            ) : (
              <p>¡Ya puedes canjear beneficios!</p>
            )}
          </div>
          <img src={MASCOT} alt="" aria-hidden className={styles.gift} />
        </div>
        <div className={styles.bar} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso al siguiente beneficio">
          <span style={{ width: `${progress}%` }} />
        </div>
      </section>

      <div className={styles.stack}>
        <Disclosure
          summary={
            <span className={styles.dHead}>
              <Gift size={20} aria-hidden /> Canjear puntos
              {ready > 0 && <span className={styles.badge}>{ready}</span>}
            </span>
          }
        >
          <ul className={styles.rewards}>
            {catalog.map((r) => (
              <li key={r.key}>
                <div>
                  <strong>{r.title}</strong>
                  <span>{r.points} pts</span>
                </div>
                <Button small variant={points >= r.points ? "dark" : "secondary"} disabled={points < r.points} loading={redeem.isPending && redeem.variables === r.key} onClick={() => redeem.mutate(r.key)}>
                  {points >= r.points ? "Canjear" : `Faltan ${r.points - points}`}
                </Button>
              </li>
            ))}
          </ul>
          {coupons.length > 0 && (
            <>
              <h3 className={styles.sub}>Tus cupones</h3>
              <ul className={styles.coupons}>
                {coupons.map((c) => (
                  <li key={c.code} className={c.used ? styles.used : ""}>
                    <strong>{c.title}</strong>
                    <span>{c.used ? "Usado" : "Se aplica al reservar"}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Disclosure>

        <Disclosure
          summary={
            <span className={styles.dHead}>
              <Share2 size={20} aria-hidden /> Invita y ganen 50 pts
            </span>
          }
        >
          <div className={styles.codeRow}>
            <span className={styles.code}>{user.referral_code}</span>
            <Button small variant="secondary" icon={<Copy size={16} aria-hidden />} onClick={() => navigator.clipboard?.writeText(user.referral_code).then(() => toast.show("Código copiado"))}>
              Copiar
            </Button>
            <Button small icon={<Share2 size={16} aria-hidden />} onClick={invite}>
              Compartir
            </Button>
          </div>
        </Disclosure>

        <Disclosure
          summary={
            <span className={styles.dHead}>
              <Heart size={20} aria-hidden /> Favoritos
              {favoritePlans.length > 0 && <span className={styles.badge}>{favoritePlans.length}</span>}
            </span>
          }
        >
          {favoritePlans.length === 0 ? (
            <p className="muted">Toca el corazón en un plan para guardarlo.</p>
          ) : (
            <ul className={styles.favs}>
              {favoritePlans.map((p) => (
                <li key={p.id}>
                  <PlanCard plan={p} />
                </li>
              ))}
            </ul>
          )}
        </Disclosure>

        <Disclosure
          summary={
            <span className={styles.dHead}>
              <ShieldCheck size={20} aria-hidden /> Cuenta y datos
            </span>
          }
        >
          <div className={styles.dataActions}>
            <Button variant="secondary" small icon={<Download size={16} aria-hidden />} onClick={download}>
              Descargar mis datos
            </Button>
            <Link to="/ayuda#privacidad" className={styles.policy}>
              Cómo usamos tus datos
            </Link>
          </div>
          <div className={styles.footer}>
            <Button variant="secondary" small icon={<LogOut size={16} aria-hidden />} onClick={signOut}>
              Cerrar sesión
            </Button>
            <Button variant="danger" small icon={<Trash2 size={16} aria-hidden />} onClick={() => setErasing(true)}>
              Borrar mi cuenta
            </Button>
          </div>
        </Disclosure>
      </div>

      <Link to="/aliado" className={styles.partnerLink}>
        <Store size={18} aria-hidden />
        Soy aliado
      </Link>

      <Confirm
        open={erasing}
        title="¿Borrar tu cuenta?"
        body="Cancelamos tus reservas activas y borramos tus datos personales. Tus reseñas quedan como anónimas. Esto no se puede deshacer."
        confirm="Sí, borrar todo"
        cancel="No, me quedo"
        danger
        loading={erase.isPending}
        onConfirm={() => erase.mutate()}
        onClose={() => setErasing(false)}
      />
    </main>
  );
}
