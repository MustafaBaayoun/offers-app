import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { supabase } from "./supabase";

export type Points = {
  balance: number; points_per_ad: number; ads_left: number;
  points_per_round: number; rounds_left: number; round_seconds: number;
  /** How many rounds one ad opens, and how many more rounds today's ads can still open. */
  rounds_per_ad: number; rounds_locked: number;
};

export async function fetchPoints(): Promise<Points | null> {
  const { data } = await supabase.rpc("my_points").maybeSingle<Points>();
  return data;
}

/** The player's points, loaded each time the screen is shown. */
export function usePoints() {
  const [points, setPoints] = useState<Points | null>(null);
  const reload = useCallback(async () => {
    const next = await fetchPoints();
    if (next) setPoints(next);
    return next;
  }, []);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { points, reload };
}
