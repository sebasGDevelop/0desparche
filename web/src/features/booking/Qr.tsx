import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function Qr({ value, size = 220, label }: { value: string; size?: number; label: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: "#1e242b", light: "#ffffff" } })
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
    };
  }, [value, size]);
  return src ? (
    <img src={src} width={size} height={size} alt={label} style={{ width: size, height: size, imageRendering: "pixelated" }} />
  ) : (
    <div style={{ width: size, height: size }} className="skeleton" aria-hidden />
  );
}

export function qrValue(code: string) {
  return `0DESPARCHE:${code}`;
}
