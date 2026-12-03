import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api, ApiError } from "@/data";
import { firstName } from "@/domain/format";
import type { Session } from "@/domain/types";
import { Button } from "@/ui/Button";
import { CheckField, Field } from "@/ui/Field";
import styles from "./AuthForm.module.css";

const DEMO_USER = { email: "camila@0desparche.co", password: "desparche123" };

type Mode = "registro" | "entrar";

interface Props {
  onDone?: (session: Session) => void;
  initial?: Mode;
}

type Errors = Partial<Record<"name" | "email" | "phone" | "password" | "consent" | "form", string>>;

function validate(mode: Mode, v: { name: string; email: string; phone: string; password: string; consent: boolean }): Errors {
  const e: Errors = {};
  if (mode === "registro" && v.name.trim().length < 2) e.name = "Escribe tu nombre";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = "Revisa el correo, parece incompleto";
  if (mode === "registro" && v.phone.replace(/\D/g, "").length < 7) e.phone = "Escribe un celular de al menos 7 números";
  if (v.password.length < 6) e.password = "Usa al menos 6 caracteres";
  if (mode === "registro" && !v.consent) e.consent = "Necesitamos tu autorización para poder reservar";
  return e;
}

export function AuthForm({ onDone, initial = "registro" }: Props) {
  const { signIn } = useSession();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(initial);
  const [values, setValues] = useState({ name: "", email: "", phone: "", password: "", consent: false, referral: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const set = (key: keyof typeof values) => (value: string | boolean) => setValues((v) => ({ ...v, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate(mode, values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      const session =
        mode === "registro"
          ? await api.register({ ...values, referral: values.referral || null })
          : await api.login({ email: values.email, password: values.password });
      signIn(session);
      toast.show(mode === "registro" ? `Listo ${firstName(session.user.name)}, ya tienes cuenta` : `Hola de nuevo, ${firstName(session.user.name)}`);
      onDone?.(session);
    } catch (error) {
      setErrors({ form: error instanceof ApiError ? error.message : "Algo falló, intenta otra vez" });
    } finally {
      setLoading(false);
    }
  }

  const [showReferral, setShowReferral] = useState(false);

  function useDemo() {
    setMode("entrar");
    setErrors({});
    setValues((v) => ({ ...v, email: DEMO_USER.email, password: DEMO_USER.password }));
  }

  return (
    <div className={styles.wrap}>
      <button className={styles.demo} onClick={useDemo} type="button">
        <strong>Usa la cuenta de demo</strong>
      </button>
      <div className={styles.tabs} role="tablist" aria-label="Tipo de acceso">
        <button role="tab" aria-selected={mode === "registro"} className={mode === "registro" ? styles.on : ""} onClick={() => { setMode("registro"); setErrors({}); }}>
          Crear cuenta
        </button>
        <button role="tab" aria-selected={mode === "entrar"} className={mode === "entrar" ? styles.on : ""} onClick={() => { setMode("entrar"); setErrors({}); }}>
          Ya tengo cuenta
        </button>
      </div>
      <form onSubmit={submit} className={styles.form} noValidate>
        {mode === "registro" && <Field label="Nombre" autoComplete="name" value={values.name} onChange={(e) => set("name")(e.target.value)} error={errors.name} />}
        <Field label="Correo" type="email" autoComplete="email" inputMode="email" value={values.email} onChange={(e) => set("email")(e.target.value)} error={errors.email} placeholder="tucorreo@ejemplo.com" />
        {mode === "registro" && (
          <Field label="Celular" type="tel" autoComplete="tel" inputMode="tel" value={values.phone} onChange={(e) => set("phone")(e.target.value)} error={errors.phone} placeholder="300 123 4567" hint="Para confirmarte la reserva por WhatsApp" />
        )}
        <Field
          label="Contraseña"
          type="password"
          autoComplete={mode === "registro" ? "new-password" : "current-password"}
          value={values.password}
          onChange={(e) => set("password")(e.target.value)}
          error={errors.password}
          hint={mode === "registro" ? "Mínimo 6 caracteres" : undefined}
        />
        {mode === "registro" && (
          <>
            {showReferral || values.referral ? (
              <Field label="Código de un amigo" autoFocus value={values.referral} onChange={(e) => set("referral")(e.target.value.toUpperCase())} hint="Si un amigo te invitó, ambos ganan 50 puntos" />
            ) : (
              <button type="button" className={styles.linkish} onClick={() => setShowReferral(true)}>
                Tengo código de un amigo
              </button>
            )}
            <CheckField checked={values.consent} onChange={set("consent")} error={errors.consent}>
              Acepto el <Link to="/ayuda#privacidad" target="_blank">uso de mis datos</Link>
              <span className="sr-only"> para reservar y recibir recomendaciones, según la Ley 1581 de 2012</span>
            </CheckField>
          </>
        )}
        {errors.form && (
          <p role="alert" className={styles.formError}>
            {errors.form}
          </p>
        )}
        <Button type="submit" block loading={loading}>
          {mode === "registro" ? "Crear cuenta y seguir" : "Entrar"}
        </Button>
      </form>
    </div>
  );
}
