import { cache } from "react";
import type { Plan } from "./plan-names";
import { supabase } from "./supabase";

export const dayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Beirut", dateStyle: "medium" });

// The calendar day in Beirut as YYYY-MM-DD, the format of date inputs.
export const beirutDay = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Beirut" }).format(date);

// Same rule as active_plan in the database: when paid months overlap, the higher plan counts.
export const activePlan = cache(async (businessId: string): Promise<{ plan: Plan; paidUntil: Date } | null> => {
  const now = new Date();
  const { data, error } = await (await supabase())
    .from("business_subscriptions")
    .select("plan, starts_at, ends_at")
    .eq("business_id", businessId)
    .gt("ends_at", now.toISOString())
    .order("plan", { ascending: false })
    .order("ends_at", { ascending: false });
  if (error) throw new Error(error.message);
  const active = data.find((row) => new Date(row.starts_at) <= now);
  if (!active) return null;
  // The first row of this plan ends last, so renewals already paid for are included.
  const last = data.find((row) => row.plan === active.plan)!;
  return { plan: active.plan as Plan, paidUntil: new Date(last.ends_at) };
});
