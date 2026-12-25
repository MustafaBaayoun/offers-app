// Kept apart from plans.ts, which only runs on the server.
export type Plan = "starter" | "growth" | "pro";
export const planName: Record<Plan, string> = { starter: "Starter", growth: "Growth", pro: "Pro" };
