"use client";

import { useState, useCallback, useEffect } from "react";
import {
  getCache,
  setCache,
  removeCache,
  isCacheValid,
} from "@/cache/cacheManager";

export interface UseCacheOptions<T> {
  ttlMs?: number;
  fetcher?: () => Promise<T>;
  fetchOnMount?: boolean;
}

/**
 * Hook untuk mengelola state data yang tersimpan di cache localStorage dengan TTL.
 * Memudahkan komponen membaca, memperbarui, me-refresh, dan menginvalidasi cache.
 */
export function useCache<T>(key: string, options: UseCacheOptions<T> = {}) {
  const { ttlMs = 5 * 60 * 1000, fetcher, fetchOnMount = false } = options;

  const [data, setData] = useState<T | null>(() => getCache<T>(key));
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const updateCache = useCallback(
    (value: T, customTtlMs?: number) => {
      setCache<T>(key, value, customTtlMs ?? ttlMs);
      setData(value);
    },
    [key, ttlMs]
  );

  const invalidate = useCallback(() => {
    removeCache(key);
    setData(null);
  }, [key]);

  const refresh = useCallback(
    async (force: boolean = true): Promise<T | null> => {
      if (!force && isCacheValid(key)) {
        const cached = getCache<T>(key);
        if (cached !== null) {
          setData(cached);
          return cached;
        }
      }
      if (!fetcher) return getCache<T>(key);

      setIsLoading(true);
      setError(null);
      try {
        const fresh = await fetcher();
        setCache<T>(key, fresh, ttlMs);
        setData(fresh);
        return fresh;
      } catch (err: unknown) {
        const errObj =
          err instanceof Error ? err : new Error("Gagal memuat data cache");
        setError(errObj);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [key, fetcher, ttlMs]
  );

  useEffect(() => {
    if (fetchOnMount && fetcher && !isCacheValid(key)) {
      Promise.resolve().then(() => {
        void refresh(false);
      });
    }
  }, [fetchOnMount, fetcher, key, refresh]);

  return {
    data,
    isLoading,
    error,
    setCache: updateCache,
    invalidate,
    refresh,
    isValid: isCacheValid(key),
  };
}

export default useCache;
