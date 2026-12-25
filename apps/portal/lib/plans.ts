import { pickActivePlan, type ActivePlan, type PlanMonth } from "@offers/shared";
import { cache } from "react";
import { supabase } from "./supabase";

export const dayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Beirut", dateStyle: "medium" });

export const activePlan = cache(async (businessId: string): Promise<ActivePlan | null> => {
  const now = new Date();
  const { data, error } = await (await supabase())
    .from("business_subscriptions")
    .select("plan, starts_at, ends_at")
    .eq("business_id", businessId)
    .gt("ends_at", now.toISOString())
    .order("plan", { ascending: false })
    .order("ends_at", { ascending: false });
  if (error) throw new Error(error.message);
  return pickActivePlan(data as PlanMonth[], now);
});
