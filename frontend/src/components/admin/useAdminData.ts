import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { loadAdmin, readAdmin, subscribeAdmin } from "@/lib/admin-store";

/** Shows what was loaded last time straight away, then fetches the latest. */
export function useAdminData<T>(path: string, { every }: { every?: number } = {}) {
  const data = useSyncExternalStore(subscribeAdmin, () => readAdmin<T>(path), () => undefined);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => loadAdmin(path).then(setError), [path]);

  useEffect(() => {
    void reload();
    if (!every) return;
    const timer = setInterval(() => document.visibilityState === "visible" && void reload(), every);
    return () => clearInterval(timer);
  }, [reload, every]);

  return { data, error, reload };
}
