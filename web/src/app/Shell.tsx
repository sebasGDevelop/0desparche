import { CircleHelp, Compass, Sparkles, Ticket, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import logo from "@/assets/logo.png";
import { api } from "@/data";
import { AuthSheet } from "@/features/auth/AuthSheet";
import { useSession } from "./session";
import styles from "./Shell.module.css";

const NAV = [
  { to: "/", label: "Hoy", icon: Sparkles, end: true },
  { to: "/explorar", label: "Explorar", icon: Compass, end: false },
  { to: "/mis-planes", label: "Mis planes", icon: Ticket, end: false },
  { to: "/perfil", label: "Perfil", icon: UserRound, end: false },
];

export function Shell({ children }: { children: ReactNode }) {
  const { user } = useSession();
  return (
    <>
      <a href="#contenido" className={styles.skip}>
        Saltar al contenido
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.logo} aria-label="0desparche, ir al inicio">
            <img src={logo} alt="" width={92} height={40} />
          </Link>
          <nav className={styles.topNav} aria-label="Principal">
            {NAV.slice(0, 3).map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? styles.active : "")}>
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/ayuda" className={({ isActive }) => (isActive ? styles.active : "")}>
              Ayuda
            </NavLink>
          </nav>
          <div className={styles.right}>
            {api.mode === "local" && <span className={styles.demo}>Demo</span>}
            <Link to="/ayuda" className={styles.help} aria-label="Ayuda">
              <CircleHelp size={22} aria-hidden />
            </Link>
            {user ? (
              <Link to={user.role === "partner" ? "/aliado" : "/perfil"} className={styles.me}>
                {user.role !== "partner" && <span className={styles.points}>{user.points} pts</span>}
                <span className={styles.avatar} aria-hidden>
                  {user.name.charAt(0)}
                </span>
                <span className="sr-only">{user.role === "partner" ? "Panel del aliado" : "Mi perfil"}</span>
              </Link>
            ) : (
              <Link to="/entrar?modo=entrar" className={styles.signin}>
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>
      <div id="contenido">{children}</div>
      <nav className={styles.tabbar} aria-label="Principal">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? styles.tabOn : styles.tab)}>
            <Icon size={22} aria-hidden />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <AuthSheet />
    </>
  );
}
