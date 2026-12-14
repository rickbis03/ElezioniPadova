import { useState, useEffect, useCallback, useRef } from "react";

type ParamValue = string | null;

function readParams(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

export function useUrlParams<T extends Record<string, ParamValue>>(defaults: T): [T, (patch: Partial<T>) => void] {
  const [params, setParams] = useState<T>(() => {
    const sp = readParams();
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const v = sp.get(key);
      if (v !== null) (result as Record<string, ParamValue>)[key] = v;
    }
    return result;
  });

  const pendingRef = useRef<T | null>(null);

  useEffect(() => {
    if (!pendingRef.current) return;
    const next = pendingRef.current;
    pendingRef.current = null;
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) {
      if (v && v !== defaults[k as keyof T]) sp.set(k, v);
    }
    const qs = sp.toString();
    const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  }, [params, defaults]);

  const update = useCallback((patch: Partial<T>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      pendingRef.current = next;
      return next;
    });
  }, []);

  return [params, update];
}
