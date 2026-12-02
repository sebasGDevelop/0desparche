import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { keys } from "@/app/queries";
import { useToast } from "@/app/toast";
import { api, ApiError } from "@/data";
import type { Booking } from "@/domain/types";
import { Button } from "@/ui/Button";
import { Sheet } from "@/ui/Sheet";

const LABELS = ["", "No me gustó", "Regular", "Estuvo bien", "Muy bueno", "¡Increíble!"];

interface Props {
  booking: Booking | null;
  onClose: () => void;
  onDone: () => void;
}

export function ReviewSheet({ booking, onClose, onDone }: Props) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const client = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    setRating(0);
    setComment("");
    setError(null);
  }, [booking?.code]);

  const send = useMutation({
    mutationFn: () => api.review(booking!.code, { rating, comment }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: keys.bookings });
      client.invalidateQueries({ queryKey: ["plan"] });
      client.invalidateQueries({ queryKey: keys.plans });
      toast.show("Gracias, tu reseña ayuda a otros a decidir");
      onDone();
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "No pudimos guardar tu reseña"),
  });

  return (
    <Sheet open={!!booking} title="¿Qué tal estuvo?" onClose={onClose}>
      <p className="muted">{booking?.experience.title}</p>
      <div role="radiogroup" aria-label="Calificación" style={{ display: "flex", gap: 6 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} de 5, ${LABELS[n]}`}
            onClick={() => setRating(n)}
            style={{ background: "none", border: 0, padding: 4, cursor: "pointer" }}
          >
            <Star size={36} fill={n <= rating ? "#ffd166" : "none"} stroke={n <= rating ? "#e0a800" : "#cfd4da"} aria-hidden />
          </button>
        ))}
      </div>
      <p style={{ fontWeight: 700, minHeight: 24 }} aria-live="polite">
        {LABELS[rating]}
      </p>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontWeight: 700 }}>
        Cuéntale a otros (opcional)
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, 500))}
          rows={3}
          placeholder="Lo mejor fue..."
          style={{ font: "inherit", padding: 12, borderRadius: "var(--r-md)", border: "1.5px solid var(--line-strong)", resize: "vertical", fontWeight: 400 }}
        />
      </label>
      {error && (
        <p role="alert" style={{ color: "#8f1010", fontWeight: 600 }}>
          {error}
        </p>
      )}
      <Button block disabled={!rating} loading={send.isPending} onClick={() => send.mutate()}>
        {rating ? "Publicar reseña" : "Elige de 1 a 5 estrellas"}
      </Button>
    </Sheet>
  );
}
