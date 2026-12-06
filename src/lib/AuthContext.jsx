"use client";

import { createContext, useContext, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { signOut } from "@/lib/auth-actions-client";
import { toast } from "sonner";
import { currentPath } from "@/lib/authReturnTo";

const authQuery = { queryKey: ["auth", "me"], queryFn: async () => {
  const response = await fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" });
  if (!response.ok) throw new Error("Could not load your session.");
  return response.json();
}, staleTime: 60_000, retry: false };
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);
  const value = useMemo(() => ({
    user: data?.user ?? null, isAuthenticated: Boolean(data?.user), isLoadingAuth: isPending,
    authError: error ? { type: "unknown", message: error.message } : null,
    refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
    logout: async () => {
      try { await signOut(); }
      catch { toast.error("Could not complete sign out. Please try again."); }
      finally {
        queryClient.setQueryData(authQuery.queryKey, { user: null });
        window.location.assign("/");
      }
    },
    navigateToLogin: () => window.location.assign(`/login?returnTo=${encodeURIComponent(currentPath())}`),
  }), [data, error, isPending, queryClient]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error("useAuth must be used inside AuthProvider"); return context; }
