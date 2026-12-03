import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Shell } from "@/app/Shell";
import { AuthPage } from "@/features/auth/AuthPage";
import { BookingPage } from "@/features/booking/BookingPage";
import { ConfirmationPage } from "@/features/booking/ConfirmationPage";
import { ExplorePage } from "@/features/explore/ExplorePage";
import { HelpPage } from "@/features/help/HelpPage";
import { ComparePage } from "@/features/compare/ComparePage";
import { AdminPage } from "@/features/manage/AdminPage";
import { PartnerPage } from "@/features/partner/PartnerPage";
import { PlanPage } from "@/features/plan/PlanPage";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { ResultsPage } from "@/features/today/ResultsPage";
import { TodayPage } from "@/features/today/TodayPage";
import { TripsPage } from "@/features/trips/TripsPage";
import { ButtonLink } from "@/ui/Button";
import { Empty } from "@/ui/States";

const TITLES: Record<string, string> = {
  "/": "¿Qué hacemos hoy?",
  "/resultados": "Tus planes",
  "/explorar": "Explora Bogotá",
  "/mis-planes": "Mis planes",
  "/perfil": "Perfil",
  "/aliado": "Panel del aliado",
  "/ayuda": "Ayuda",
  "/entrar": "Tu cuenta",
};

function PageEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0 });
    const title = TITLES[pathname];
    document.title = title ? `${title} | 0desparche` : "0desparche";
  }, [pathname, hash]);
  return null;
}

function NotFound() {
  return (
    <main className="page">
      <Empty title="Esta página no existe" body="Puede que el enlace esté mal escrito." action={<ButtonLink to="/">Ir al inicio</ButtonLink>} />
    </main>
  );
}

export function App() {
  return (
    <Shell>
      <PageEffects />
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/resultados" element={<ResultsPage />} />
        <Route path="/explorar" element={<ExplorePage />} />
        <Route path="/plan/:slug" element={<PlanPage />} />
        <Route path="/plan/:slug/reservar" element={<BookingPage />} />
        <Route path="/reserva/:code" element={<ConfirmationPage />} />
        <Route path="/mis-planes" element={<TripsPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
        <Route path="/entrar" element={<AuthPage />} />
        <Route path="/aliado" element={<PartnerPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/comparar/:a" element={<ComparePage />} />
        <Route path="/comparar/:a/:b" element={<ComparePage />} />
        <Route path="/ayuda" element={<HelpPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Shell>
  );
}
