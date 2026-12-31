export * from "./business.ts";
export * from "./business-strings.ts";

export type Lang = "en" | "ar";

/** Where the portal is online. The privacy policy and the account deletion page are there. */
export const siteUrl = "https://offers-app-lake.vercel.app";
/** The public address for privacy questions and account deletion. It must also be on the Google Play listing. */
export const contactEmail = "";
export type Period = "daily" | "weekly" | "monthly" | "seasonal";
export type Currency = "USD" | "LBP";
export type BusinessStatus = "pending" | "approved" | "blocked";

export const periods: Period[] = ["daily", "weekly", "monthly", "seasonal"];

export const periodLabel: Record<Lang, Record<Period, string>> = {
  en: { daily: "Daily: use it the same day", weekly: "Weekly: use it the same week", monthly: "Monthly: use it the same month", seasonal: "Seasonal: use it before the offer ends" },
  ar: { daily: "يومي: يُستعمل في اليوم نفسه", weekly: "أسبوعي: يُستعمل في الأسبوع نفسه", monthly: "شهري: يُستعمل في الشهر نفسه", seasonal: "موسمي: يُستعمل قبل انتهاء العرض" },
};

// Keys are the messages raised by the database functions.
const errors = {
  must_be_18: ["You must be 18 or older to claim offers.", "يجب أن يكون عمرك 18 سنة أو أكثر للحصول على العروض."],
  offer_unavailable: ["This offer is no longer available.", "هذا العرض لم يعد متاحًا."],
  offer_sold_out: ["All coupons for this offer are taken.", "نفدت قسائم هذا العرض."],
  not_enough_points: ["You do not have enough points for this coupon.", "ليست لديك نقاط كافية لهذه القسيمة."],
  already_claimed: ["You already got this coupon. Each player can get it once.", "حصلت على هذه القسيمة من قبل. يمكن لكل لاعب الحصول عليها مرة واحدة."],
  app_outdated: ["Update the app to get coupons.", "حدّث التطبيق للحصول على القسائم."],
  device_full: ["Other accounts already got coupons on this phone. Use one of those accounts.", "حصلت حسابات أخرى على قسائم على هذا الهاتف. استخدم أحد تلك الحسابات."],
  phone_needed: ["Confirm your mobile number first.", "أكّد رقم جوالك أولًا."],
  phone_exists: ["This number belongs to another account. Log in with that account, or use another number.", "هذا الرقم مرتبط بحساب آخر. سجّل الدخول بذلك الحساب أو استخدم رقمًا آخر."],
  coupon_unavailable: ["This coupon was used or has expired.", "هذه القسيمة مستعملة أو منتهية الصلاحية."],
  code_invalid: ["This code is wrong, used or expired.", "هذا الرمز خاطئ أو مستعمل أو منتهي الصلاحية."],
  bill_invalid: ["Enter a valid bill total.", "أدخل قيمة فاتورة صحيحة."],
  already_has_business: ["Your account already has a business.", "حسابك مرتبط بمتجر بالفعل."],
  owns_business: ["This account owns a business. Contact us to close it first.", "هذا الحساب يملك متجرًا. تواصل معنا لإغلاقه أولًا."],
  plan_required: ["Choose a plan first, then publish this offer.", "اختر اشتراكًا أولًا، ثم انشر هذا العرض."],
  plan_limit: ["Your plan has no room for another live offer. Pause one or choose a higher plan.", "لا يتسع اشتراكك لعرض منشور آخر. أوقف عرضًا أو اختر اشتراكًا أعلى."],
  plan_request_gone: ["This request was changed or already confirmed. Check the list again.", "تغيّر هذا الطلب أو تم تأكيده بالفعل. راجع القائمة مرة أخرى."],
  invalid_credentials: ["Wrong email or password.", "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  user_already_exists: ["This email already has an account.", "هذا البريد الإلكتروني لديه حساب بالفعل."],
  weak_password: ["Use at least 8 characters for the password.", "استخدم 8 أحرف على الأقل لكلمة المرور."],
  email_not_confirmed: ["Confirm your email first, then log in.", "أكّد بريدك الإلكتروني أولًا ثم سجّل الدخول."],
  otp_expired: ["This code is wrong or has expired.", "هذا الرمز خاطئ أو منتهي الصلاحية."],
  over_email_send_rate_limit: ["Too many emails sent. Wait a few minutes, then try again.", "أُرسلت رسائل كثيرة. انتظر بضع دقائق ثم حاول مرة أخرى."],
  email_address_not_authorized: ["We cannot send email to this address yet.", "لا يمكننا إرسال رسائل إلى هذا العنوان بعد."],
  email_address_invalid: ["Enter a valid email address.", "أدخل بريدًا إلكترونيًا صحيحًا."],
  sms_send_failed: ["We could not send a code to this number. Check it and try again.", "تعذّر إرسال رمز إلى هذا الرقم. تحقق منه وحاول مرة أخرى."],
  over_sms_send_rate_limit: ["Too many codes sent. Wait a minute, then try again.", "أُرسلت رموز كثيرة. انتظر دقيقة ثم حاول مرة أخرى."],
  birth_date_invalid: ["Enter your real birth date.", "أدخل تاريخ ميلادك الصحيح."],
  validation_failed: ["Enter a valid email address.", "أدخل بريدًا إلكترونيًا صحيحًا."],
  unknown: ["Something went wrong. Please try again.", "حدث خطأ. حاول مرة أخرى."],
} satisfies Record<string, [string, string]>;

export function errorText(error: { message?: string; code?: string }, lang: Lang): string {
  const keys = Object.keys(errors) as (keyof typeof errors)[];
  const key = keys.find((k) => k === error.code || k === error.message) ?? "unknown";
  return errors[key][lang === "ar" ? 1 : 0];
}

export function money(amount: number, currency: Currency, lang: Lang): string {
  const digits = currency === "LBP" ? 0 : 2;
  const text = amount.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (currency === "USD") return `$${text}`;
  return lang === "ar" ? `${text} ل.ل.` : `LBP ${text}`;
}

export function offerTitle(offer: { title_en: string; title_ar: string }, lang: Lang): string {
  return lang === "ar" ? offer.title_ar || offer.title_en : offer.title_en || offer.title_ar;
}
