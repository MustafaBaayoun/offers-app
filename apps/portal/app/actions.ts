"use server";

import { errorText, periods, type Currency, type Period } from "@offers/shared";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLang, getStrings } from "@/lib/i18n";
import { requireBusiness, supabase } from "@/lib/supabase";

export type FormState = { error?: string; notice?: string } | null;

// The header depends on the login and the business, so refresh the layout along with the page.
function goTo(path: string): never {
  revalidatePath("/", "layout");
  redirect(path);
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function authenticate(_: FormState, form: FormData): Promise<FormState> {
  const { lang, t } = await getStrings();
  const client = await supabase();
  const credentials = { email: text(form, "email"), password: String(form.get("password") ?? "") };
  if (form.get("mode") === "signup") {
    if (credentials.password.length < 8) return { error: errorText({ code: "weak_password" }, lang) };
    const { data, error } = await client.auth.signUp(credentials);
    if (error) return { error: errorText(error, lang) };
    if (!data.session) return { notice: t.checkEmail };
  } else {
    const { error } = await client.auth.signInWithPassword(credentials);
    if (error) return { error: errorText(error, lang) };
  }
  goTo("/");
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

export async function createOffer(_: FormState, form: FormData): Promise<FormState> {
  const { lang, t } = await getStrings();
  const business = await requireBusiness();
  const title_en = text(form, "title_en");
  const title_ar = text(form, "title_ar");
  if (!title_en && !title_ar) return { error: t.oneTitle };
  const period = text(form, "period") as Period;
  const lastDay = text(form, "ends");
  if (!periods.includes(period) || !/^\d{4}-\d{2}-\d{2}$/.test(lastDay)) return { error: errorText({}, lang) };
  const { error } = await (await supabase()).from("offers").insert({
    business_id: business.id, title_en, title_ar, period, status: "live",
    percent_off: Number(form.get("percent")),
    // Postgres applies Beirut's own clock changes; the offer runs to the end of the chosen day.
    ends_at: `${lastDay} 23:59:59 Asia/Beirut`,
    max_claims: text(form, "limit") ? Number(form.get("limit")) : null,
  });
  if (error) return { error: errorText(error, lang) };
  revalidatePath("/offers");
  return null;
}

export async function setOfferStatus(id: string, status: "live" | "paused") {
  const { error } = await (await supabase()).from("offers").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/offers");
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
