import { createContext, useContext, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getBootstrap } from "@/lib/actions-client";

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["bootstrap"],
    queryFn: () => getBootstrap(),
    staleTime: 20000,
  });

  const value = useMemo(
    () => ({
      isLoading: query.isLoading,
      error: query.error,
      data: query.data || null,
      user: query.data?.user || null,
      profile: query.data?.profile || null,
      groups: query.data?.groups || [],
      invites: query.data?.invites || [],
      unread: query.data?.unread || 0,
      refresh: () => queryClient.invalidateQueries({ queryKey: ["bootstrap"] }),
    }),
    [query, queryClient],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const value = useContext(AppDataContext);
  if (!value) throw new Error("useAppData must be used inside AppDataProvider");
  return value;
}
