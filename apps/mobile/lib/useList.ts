import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

type Result<T> = PromiseLike<{ data: T[] | null; error: { message?: string } | null }>;

/** Loads a list each time the screen is shown, and again on pull to refresh. */
export function useList<T>(load: () => Result<T>) {
  const [items, setItems] = useState<T[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const loader = useRef(load);

  const reload = useCallback(async () => {
    const { data, error } = await loader.current();
    setFailed(!!error);
    if (data) setItems(data);
  }, []);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };
  return { items, failed, refreshing, refresh, reload };
}
