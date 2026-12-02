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
    a: "Sí, gratis hasta 24 horas antes desde Mis planes. Si no vas y no cancelas, podemos limitar tus próximas reservas.",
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
      <p className="muted" style={{ marginTop: 8 }}>
        Respuestas cortas a lo que más nos preguntan.
      </p>

      <section className={styles.section} aria-labelledby="preguntas">
        <h2 id="preguntas" className="sr-only">
          Preguntas frecuentes
        </h2>
        <div className={styles.faq}>
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.section} id="privacidad" aria-labelledby="titulo-privacidad">
        <h2 id="titulo-privacidad">Cómo usamos tus datos</h2>
        <div className={styles.card}>
          <p>Cumplimos la Ley 1581 de 2012 de protección de datos personales en Colombia.</p>
          <ul>
            <li>Pedimos solo nombre, correo y celular para gestionar tus reservas.</li>
            <li>Usamos tus búsquedas, favoritos y reservas para recomendarte mejores planes.</li>
            <li>Al aliado solo le mostramos tu nombre, la hora y el número de personas.</li>
            <li>Puedes descargar o borrar tus datos cuando quieras desde tu perfil.</li>
            <li>No vendemos tu información a nadie.</li>
          </ul>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="demo">
        <h2 id="demo">Cuentas para probar</h2>
        <div className={styles.card}>
          <p>
            Usuario: <strong>camila@0desparche.co</strong> con clave <strong>desparche123</strong>
          </p>
          <p>
            Aliado: <strong>laura@barrovivo.co</strong> con clave <strong>aliado123</strong> en el <Link to="/aliado">panel de aliados</Link>
          </p>
          {api.mode === "local" && (
            <>
              <p className="muted">Esta demo guarda todo en tu navegador. Si quieres empezar de cero, reiníciala.</p>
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
            </>
          )}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="creditos">
        <h2 id="creditos">Sobre 0desparche</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          Proyecto de Marketing y Gestión de Negocios Digitales, Universidad Nacional de Colombia, 2026. Mapas de OpenStreetMap y CARTO. Íconos de Lucide.
          Los negocios de la demo son ficticios.
        </p>
      </section>
    </main>
  );
}
