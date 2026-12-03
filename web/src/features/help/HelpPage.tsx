import { useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api } from "@/data";
import { resetDemo } from "@/data/local/engine";
import { Button } from "@/ui/Button";
import styles from "./HelpPage.module.css";

const FAQ = [
  {
    q: "¿Cuánto cuesta usar 0desparche?",
    a: "Nada. Pagas el plan directamente en el lugar y al mismo precio que ves en la app. El aliado nos paga una comisión solo cuando llegas.",
  },
  {
    q: "¿El precio que veo es el final?",
    a: "Sí. Es el precio por persona con todo incluido. Si el plan tiene descuento, ya está aplicado.",
  },
  {
    q: "¿Cómo confirmo que llegué?",
    a: "Al llegar muestra el QR de tu reserva. El aliado lo escanea o escribe tu código y tú sumas 40 puntos.",
  },
  {
    q: "¿Puedo cancelar?",
    a: "Sí, gratis hasta 24 horas antes desde Mis planes. Si no llegas pierdes 20 puntos, y con 3 faltas ya no puedes cancelar gratis.",
  },
  {
    q: "¿Para qué sirven los puntos?",
    a: "Los cambias por cupones de descuento o un 2x1. Ganas puntos al asistir a planes y al invitar amigos con tu código.",
  },
  {
    q: "¿Las reseñas son reales?",
    a: "Solo puede reseñar quien asistió y escaneó su QR, por eso todas dicen que la persona fue al plan.",
  },
  {
    q: "Tengo un negocio, ¿cómo me uno?",
    a: "Entra al panel de aliados. Solo pagas comisión por cliente que llega, sin mensualidad ni publicidad que no puedas medir.",
  },
];

export function HelpPage() {
  const { hash } = useLocation();
  const { signOut } = useSession();
  const client = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [hash]);

  return (
    <main className={`page ${styles.page}`}>
      <h1>Ayuda</h1>
      <div className={styles.faq}>
        {FAQ.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
        <details id="privacidad" open={hash === "#privacidad"}>
          <summary>¿Cómo usan mis datos?</summary>
          <ul>
            <li>Cumplimos la Ley 1581 de 2012.</li>
            <li>Pedimos solo nombre, correo y celular.</li>
            <li>Usamos tus búsquedas y reservas para recomendarte mejor.</li>
            <li>Al aliado solo le llega tu nombre, la hora y cuántos van.</li>
            <li>Descargas o borras tus datos desde tu perfil.</li>
            <li>No vendemos tu información.</li>
          </ul>
        </details>
        <details id="demo">
          <summary>Cuentas para probar</summary>
          <p>
            Usuario: <strong>camila@0desparche.co</strong>, clave <strong>desparche123</strong>
          </p>
          <p>
            Aliado: <strong>laura@barrovivo.co</strong>, clave <strong>aliado123</strong> en el <Link to="/aliado">panel de aliados</Link>
          </p>
          <p>
            Equipo: <strong>admin@0desparche.co</strong>, clave <strong>admin123</strong> en <Link to="/admin">catálogo</Link>
          </p>
          {api.mode === "local" && (
            <Button
              variant="secondary"
              small
              icon={<RotateCcw size={16} aria-hidden />}
              onClick={() => {
                resetDemo();
                signOut();
                client.clear();
                toast.show("Demo reiniciada");
                window.setTimeout(() => window.location.reload(), 400);
              }}
            >
              Reiniciar demo
            </Button>
          )}
        </details>
        <details>
          <summary>Sobre 0desparche</summary>
          <p>
            Proyecto de Marketing y Gestión de Negocios Digitales, Universidad Nacional de Colombia, 2026. Mapas de OpenStreetMap y CARTO. Íconos de Lucide. Los negocios de la demo son
            ficticios.
          </p>
        </details>
      </div>
    </main>
  );
}
