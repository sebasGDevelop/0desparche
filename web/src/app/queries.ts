import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/data";
import type { RecommendQuery } from "@/domain/types";
import { useSession } from "./session";

export const keys = {
  plans: ["planes"] as const,
  plan: (slug: string) => ["plan", slug] as const,
  availability: (slug: string, day: string) => ["disponibilidad", slug, day] as const,
  recommend: (q: RecommendQuery) => ["recomendados", q] as const,
  bookings: ["reservas"] as const,
  booking: (code: string) => ["reserva", code] as const,
  favorites: ["favoritos"] as const,
  rewards: ["puntos"] as const,
  partner: ["aliado"] as const,
};

export function usePlans() {
  return useQuery({ queryKey: keys.plans, queryFn: api.plans });
}

export function usePlan(slug: string) {
  return useQuery({ queryKey: keys.plan(slug), queryFn: () => api.plan(slug), retry: false });
}

export function useRecommend(q: RecommendQuery) {
  return useQuery({ queryKey: keys.recommend(q), queryFn: () => api.recommend(q) });
}

export function useAvailability(slug: string, day: string) {
  return useQuery({ queryKey: keys.availability(slug, day), queryFn: () => api.availability(slug, day) });
}

export function useBookings() {
  const { user } = useSession();
  return useQuery({ queryKey: keys.bookings, queryFn: api.bookings, enabled: !!user });
}

export function useBooking(code: string) {
  const { user } = useSession();
  return useQuery({ queryKey: keys.booking(code), queryFn: () => api.booking(code), enabled: !!user, retry: false });
}

export function useFavorites() {
  const { user } = useSession();
  return useQuery({ queryKey: keys.favorites, queryFn: api.favorites, enabled: !!user });
}

export function useRewards() {
  const { user } = useSession();
  return useQuery({ queryKey: keys.rewards, queryFn: api.rewards, enabled: !!user });
}

export function useToggleFavorite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: number; on: boolean }) => api.setFavorite(id, on),
    onMutate: async ({ id, on }) => {
      await client.cancelQueries({ queryKey: keys.favorites });
      const before = client.getQueryData<number[]>(keys.favorites) ?? [];
      client.setQueryData<number[]>(keys.favorites, on ? [id, ...before] : before.filter((x) => x !== id));
      return { before };
    },
    onError: (_e, _v, ctx) => client.setQueryData(keys.favorites, ctx?.before),
    onSuccess: (data) => client.setQueryData(keys.favorites, data),
  });
}
