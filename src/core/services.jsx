import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";

export const ServicesContext = createContext(null);
export const useServices = () => useContext(ServicesContext);

export function useSession() {
  const { session } = useServices();
  return useSyncExternalStore(session.subscribe, session.getSnapshot);
}

const loading = { status: "loading" };

export function useRequest(path, { auth = false, revision = 0 } = {}) {
  const { api } = useServices();
  const key = JSON.stringify([path, auth, revision]);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!path) return;
    const operation = new AbortController();
    api.request(path, { auth, signal: operation.signal }).then(
      (data) => {
        if (!operation.signal.aborted) setResult({ key, status: "ready", data });
      },
      (error) => {
        if (!operation.signal.aborted && error.name !== "AbortError")
          setResult({ key, status: "error", message: error.message });
      },
    );
    return () => operation.abort();
  }, [api, auth, key, path]);
  return result?.key === key ? result : loading;
}
