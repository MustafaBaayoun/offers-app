"use server";

import { errorText, periods, type Currency, type Period } from "@offers/shared";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLang, getStrings } from "@/lib/i18n";
import { beirutDay } from "@/lib/plans";
import { requireBusiness, supabase } from "@/lib/supabase";

export type FormState = { error?: string } | null;

// The header depends on the login and the business, so refresh the layout along with the page.
function goTo(path: string): never {
  revalidatePath("/", "layout");
  redirect(path);
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export type AuthView = {
  step: "login" | "signup" | "confirm" | "forgot" | "reset";
  email: string;
  error?: string;
  notice?: string;
};

export async function authenticate(form: FormData): Promise<AuthView> {
  const { lang, t } = await getStrings();
  const { auth } = await supabase();
  const email = text(form, "email");
  const password = String(form.get("password") ?? "");
  const token = text(form, "code");
  const step = text(form, "step") as AuthView["step"];
  const resend = form.get("intent") === "resend";
  const fail = (error: { code?: string; message?: string }): AuthView => ({ step, email, error: errorText(error, lang) });

  if ((step === "signup" || (step === "reset" && !resend)) && password.length < 8) return fail({ code: "weak_password" });

  if (step === "signup") {
    const { data, error } = await auth.signUp({ email, password });
    if (error) return fail(error);
    if (!data.session) return { step: "confirm", email };
  } else if (step === "confirm" && resend) {
    const { error } = await auth.resend({ type: "signup", email });
    return error ? fail(error) : { step, email, notice: t.resent };
  } else if (step === "confirm") {
    const { error } = await auth.verifyOtp({ type: "signup", email, token });
    if (error) return fail(error);
  } else if (step === "forgot" || resend) {
    const { error } = await auth.resetPasswordForEmail(email);
    return error ? fail(error) : { step: "reset", email, notice: resend ? t.resent : undefined };
  } else {
    if (step === "reset") {
      const error = await resetPassword(email, token, password);
      if (error) return fail(error);
    }
    const { error } = await auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed") return { step: "confirm", email, error: errorText(error, lang) };
    if (error) return fail(error);
  }
  goTo("/");
}

// Uses its own short-lived login, so a failed change never leaves the visitor signed in with the old password.
async function resetPassword(email: string, token: string, password: string) {
  const { auth } = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const verified = await auth.verifyOtp({ type: "recovery", email, token });
  if (verified.error) return verified.error;
  const { error } = await auth.updateUser({ password });
  return error?.code === "same_password" ? null : error;
}

export async function logout() {
  await (await supabase()).auth.signOut({ scope: "local" });
  goTo("/login");
}

export async function toggleLang() {
  const next = (await getLang()) === "ar" ? "en" : "ar";
  (await cookies()).set("lang", next, { maxAge: 31536000, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function createBusiness(_: FormState, form: FormData): Promise<FormState> {
  const { error } = await (await supabase()).rpc("create_business", {
    p_name: text(form, "name"), p_category: text(form, "category"),
    p_city: text(form, "city"), p_phone: text(form, "phone"),
  });
  if (error) return { error: errorText(error, await getLang()) };
  goTo("/");
}

// Adds an offer, or changes the one with this id. The database checks who may do it.
export async function saveOffer(businessId: string, id: string | null, backTo: string | null, form: FormData): Promise<FormState> {
  const { lang, t } = await getStrings();
  const title_en = text(form, "title_en");
  const title_ar = text(form, "title_ar");
  if (!title_en && !title_ar) return { error: t.oneTitle };
  const period = text(form, "period") as Period;
  const lastDay = text(form, "ends");
  if (!periods.includes(period) || !/^\d{4}-\d{2}-\d{2}$/.test(lastDay)) return { error: errorText({}, lang) };
  if (lastDay < beirutDay(new Date())) return { error: t.pastDay };
  const percent_off = Number(form.get("percent"));
  const points_price = Number(form.get("points"));
  if (points_price > 0 && percent_off > 25) return { error: t.pointsHelp };
  const values = {
    title_en, title_ar, period, percent_off, points_price,
    // Postgres applies Beirut's own clock changes; the offer runs to the end of the chosen day.
    ends_at: `${lastDay} 23:59:59 Asia/Beirut`,
    max_claims: text(form, "limit") ? Number(form.get("limit")) : null,
  };
  const offers = (await supabase()).from("offers");
  // Asking for the saved row turns an edit that changed nothing into an error.
  const { error } = id
    ? await offers.update(values).eq("id", id).select("id").single()
    : await offers.insert({ ...values, business_id: businessId, status: form.get("intent") === "draft" ? "draft" : "live" });
  if (error) return { error: errorText(error, lang) };
  if (backTo?.startsWith("/") && !backTo.startsWith("//")) goTo(backTo);
  revalidatePath("/", "layout");
  return null;
}

export async function setOfferStatus(id: string, status: "live" | "paused"): Promise<FormState> {
  const { error } = await (await supabase()).from("offers").update({ status }).eq("id", id);
  if (error) return { error: errorText(error, await getLang()) };
  revalidatePath("/", "layout");
  return null;
}

// Saves the phone number too, because we call it to arrange the payment.
export async function requestPlan(_: FormState, form: FormData): Promise<FormState> {
  const lang = await getLang();
  const business = await requireBusiness();
  const client = await supabase();
  const saved = await client.from("businesses").update({ phone: text(form, "phone") }).eq("id", business.id);
  const { error } = saved.error ? saved : await client.rpc("request_plan", {
    p_business_id: business.id, p_plan: text(form, "plan"),
  });
  if (error) return { error: errorText(error, lang) };
  revalidatePath("/", "layout");
  return null;
}

export async function cancelPlanRequest(id: string) {
  const { error } = await (await supabase()).rpc("cancel_plan_request", { p_id: id });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function confirmPlan(id: string): Promise<FormState> {
  const { error } = await (await supabase()).rpc("confirm_plan", { p_id: id });
  // Refresh in both cases: a request that changed should show its new plan.
  revalidatePath("/", "layout");
  return error ? { error: errorText(error, await getLang()) } : null;
}

export async function setBusinessStatus(id: string, status: "approved" | "blocked") {
  const { error } = await (await supabase()).rpc("set_business_status", { p_business_id: id, p_status: status });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export type CouponInfo = { title_en: string; title_ar: string; percent_off: number };

export async function checkCoupon(code: string): Promise<{ error: string } | { coupon: CouponInfo }> {
  const { data, error } = await (await supabase()).rpc("check_coupon", { p_code: code }).single();
  if (error) return { error: errorText(error, await getLang()) };
  return { coupon: data as CouponInfo };
}

export type Receipt = { discount_amount: number; amount_due: number };

export async function redeemCoupon(
  code: string, bill: number, currency: Currency,
): Promise<{ error: string } | { receipt: Receipt }> {
  const { data, error } = await (await supabase())
    .rpc("redeem_coupon", { p_code: code, p_bill: bill, p_currency: currency }).single();
  if (error) return { error: errorText(error, await getLang()) };
  return { receipt: data as Receipt };
}
