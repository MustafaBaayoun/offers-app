import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";

export type RoundResult = { result: "granted" | "too_short" | "daily_limit" | "ad_needed" | "unknown_round"; points: number };

/** Tells the server when a round starts and ends. The server decides on the points and never sees the score. */
export function useRoundPoints(phase: "ready" | "playing" | "over"): RoundResult | null {
  const round = useRef<Promise<string | null> | null>(null);
  const [earned, setEarned] = useState<RoundResult | null>(null);

  useEffect(() => {
    if (phase === "playing") {
      setEarned(null);
      round.current = (async () => (await supabase.rpc("start_round")).data as string | null)();
    }
    if (phase !== "over" || !round.current) return;
    let shown = true;
    const started = round.current;
    round.current = null;
    (async () => {
      const id = await started;
      if (!id) return; // Offline: the round is just for fun.
      const { data } = await supabase.rpc("finish_round", { p_round_id: id }).maybeSingle<RoundResult>();
      if (shown) setEarned(data);
    })();
    return () => { shown = false; };
  }, [phase]);

  return earned;
}
