import { Heart } from "lucide-react";
import { useFavorites, useToggleFavorite } from "@/app/queries";
import { useSession } from "@/app/session";
import { useToast } from "@/app/toast";
import { api } from "@/data";

interface Props {
  planId: number;
  title: string;
  className?: string;
}

export function FavoriteButton({ planId, title, className }: Props) {
  const { user, askAuth } = useSession();
  const favorites = useFavorites();
  const toggle = useToggleFavorite();
  const toast = useToast();
  const on = !!favorites.data?.includes(planId);

  const run = (next: boolean) =>
    toggle.mutate(
      { id: planId, on: next },
      {
        onSuccess: () => {
          api.track("favorito", { plan: planId, on: next });
          toast.show(next ? "Guardado en tus favoritos" : "Quitado de favoritos", "ok", { label: "Deshacer", run: () => toggle.mutate({ id: planId, on: !next }) });
        },
      },
    );

  return (
    <button
      className={className}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
          askAuth("Entra para guardar tus planes favoritos");
          return;
        }
        run(!on);
      }}
      aria-pressed={on}
      aria-label={on ? `Quitar ${title} de favoritos` : `Guardar ${title} en favoritos`}
      style={{
        width: 44,
        height: 44,
        borderRadius: "50%",
        border: 0,
        background: "rgb(255 255 255 / 92%)",
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
        boxShadow: "var(--shadow-1)",
        zIndex: 2,
      }}
    >
      <Heart size={20} fill={on ? "#e61919" : "none"} stroke={on ? "#e61919" : "#1e242b"} aria-hidden />
    </button>
  );
}
