import { useEffect, useRef, useState } from "react";
import { Sheet } from "@/ui/Sheet";

interface Detector {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options: { formats: string[] }) => Detector;
  }
}

interface Props {
  open: boolean;
  onClose: () => void;
  onCode: (code: string) => void;
}

export function Scanner({ open, onClose, onCode }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState("Apunta la cámara al QR del cliente");

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;
    const supported = typeof window.BarcodeDetector === "function" && !!navigator.mediaDevices?.getUserMedia;
    if (!supported) {
      setMessage("Tu navegador no puede leer QR con la cámara. Escribe el código que aparece debajo del QR.");
      return;
    }
    const detector = new window.BarcodeDetector!({ formats: ["qr_code"] });
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        stream = s;
        if (!video.current || stopped) return;
        video.current.srcObject = s;
        video.current.play();
        const scan = async () => {
          if (stopped || !video.current) return;
          try {
            const found = await detector.detect(video.current);
            const raw = found[0]?.rawValue;
            if (raw) {
              onCode(raw.replace(/^0DESPARCHE:/, "").trim().toUpperCase());
              return;
            }
          } catch {
            setMessage("No pudimos leer el código, acerca un poco más el celular");
          }
          frame = window.setTimeout(scan, 300);
        };
        scan();
      })
      .catch(() => setMessage("Necesitamos permiso para usar la cámara. También puedes escribir el código."));
    return () => {
      stopped = true;
      window.clearTimeout(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, onCode]);

  return (
    <Sheet open={open} title="Escanear QR" onClose={onClose}>
      <video ref={video} muted playsInline style={{ width: "100%", borderRadius: "var(--r-md)", background: "var(--ink)", aspectRatio: "1", objectFit: "cover" }} />
      <p className="muted" aria-live="polite">
        {message}
      </p>
    </Sheet>
  );
}
