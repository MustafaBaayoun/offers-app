import type { Lang } from "@offers/shared";
import { cookies } from "next/headers";

const en = {
  portal: "Business portal", login: "Log in", signup: "Create account", logout: "Log out",
  email: "Email", password: "Password", haveAccount: "I already have an account", noAccount: "Create a new account",
  checkEmail: "We sent an email to", code6: "Code from the email", confirmEmail: "Confirm email", resend: "Send a new email", resent: "We sent a new email.",
  codeHelp: "If the email has a link and no code, open the link and then log in. No email? Check spam, or you may already have an account.",
  forgot: "Forgot your password?", sendCode: "Send reset email", newPassword: "New password", savePassword: "Save password", backToLogin: "Back to log in",
  dashboard: "Dashboard", offers: "Offers", redeem: "Redeem", admin: "Admin",
  startTitle: "Tell us about your business", name: "Business name", category: "Category", city: "City",
  phone: "Phone", save: "Save",
  pending: "Your business is waiting for approval. You can prepare offers now. Players see them after approval.",
  blocked: "Your business is blocked. Contact us for help.",
  last30: "Last 30 days", claimed: "Coupons claimed", redeemed: "Coupons redeemed", sales: "Sales after discount",
  discounts: "Discounts given", byOffer: "By offer", offer: "Offer", noOffers: "No offers yet.",
  salesNote: "Counts only bills entered when a coupon is redeemed.",
  newOffer: "New offer", titleEn: "Title in English", titleAr: "Title in Arabic", oneTitle: "Fill in at least one title.",
  percent: "Discount %", period: "One coupon per player", ends: "Last day", limit: "Coupon limit (optional)",
  pointsPrice: "Price in points", pointsHelp: "0 means free. Offers that cost points can give up to 25% off.", free: "Free",
  publish: "Publish", pause: "Pause", resume: "Resume", live: "Live", paused: "Paused", draft: "Draft", ended: "Ended",
  code: "Coupon code", scan: "Scan with camera", stopScan: "Stop camera", noCamera: "The camera is not available. Type the code instead.",
  check: "Check code", off: "off", bill: "Bill total before discount", currency: "Currency", confirm: "Redeem coupon",
  done: "Coupon redeemed", collect: "Collect from the customer", discount: "Discount", next: "Next coupon", cancel: "Cancel",
  approve: "Approve", block: "Block", approved: "Approved", pendingShort: "Pending", blockedShort: "Blocked",
};
export type Strings = typeof en;

const ar: Strings = {
  portal: "بوابة المتاجر", login: "تسجيل الدخول", signup: "إنشاء حساب", logout: "تسجيل الخروج",
  email: "البريد الإلكتروني", password: "كلمة المرور", haveAccount: "لدي حساب", noAccount: "إنشاء حساب جديد",
  checkEmail: "أرسلنا رسالة إلى", code6: "الرمز من الرسالة", confirmEmail: "تأكيد البريد", resend: "إرسال رسالة جديدة", resent: "أرسلنا رسالة جديدة.",
  codeHelp: "إذا كان في الرسالة رابط بلا رمز، فافتح الرابط ثم سجّل الدخول. لم تصلك رسالة؟ تحقق من البريد غير المرغوب فيه، أو قد يكون لديك حساب بالفعل.",
  forgot: "نسيت كلمة المرور؟", sendCode: "إرسال رسالة إعادة التعيين", newPassword: "كلمة المرور الجديدة", savePassword: "حفظ كلمة المرور", backToLogin: "العودة إلى تسجيل الدخول",
  dashboard: "لوحة المتابعة", offers: "العروض", redeem: "صرف قسيمة", admin: "الإدارة",
  startTitle: "أخبرنا عن متجرك", name: "اسم المتجر", category: "الفئة", city: "المدينة",
  phone: "الهاتف", save: "حفظ",
  pending: "متجرك بانتظار الموافقة. يمكنك تجهيز العروض الآن، وستظهر للاعبين بعد الموافقة.",
  blocked: "متجرك محظور. تواصل معنا للمساعدة.",
  last30: "آخر 30 يومًا", claimed: "القسائم المحجوزة", redeemed: "القسائم المصروفة", sales: "المبيعات بعد الخصم",
  discounts: "الخصومات الممنوحة", byOffer: "حسب العرض", offer: "العرض", noOffers: "لا توجد عروض بعد.",
  salesNote: "تشمل فقط الفواتير المُدخلة عند صرف القسائم.",
  newOffer: "عرض جديد", titleEn: "العنوان بالإنجليزية", titleAr: "العنوان بالعربية", oneTitle: "املأ عنوانًا واحدًا على الأقل.",
  percent: "نسبة الخصم %", period: "قسيمة واحدة لكل لاعب", ends: "آخر يوم", limit: "الحد الأقصى للقسائم (اختياري)",
  pointsPrice: "السعر بالنقاط", pointsHelp: "0 يعني مجانًا. العروض التي تكلف نقاطًا يمكن أن تمنح خصمًا حتى 25%.", free: "مجانًا",
  publish: "نشر", pause: "إيقاف مؤقت", resume: "استئناف", live: "منشور", paused: "متوقف", draft: "مسودة", ended: "منتهٍ",
  code: "رمز القسيمة", scan: "مسح بالكاميرا", stopScan: "إيقاف الكاميرا", noCamera: "الكاميرا غير متاحة. اكتب الرمز بدلًا من ذلك.",
  check: "تحقق من الرمز", off: "خصم", bill: "قيمة الفاتورة قبل الخصم", currency: "العملة", confirm: "صرف القسيمة",
  done: "تم صرف القسيمة", collect: "المبلغ المطلوب من الزبون", discount: "الخصم", next: "القسيمة التالية", cancel: "إلغاء",
  approve: "موافقة", block: "حظر", approved: "موافق عليه", pendingShort: "بالانتظار", blockedShort: "محظور",
};

export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "ar" ? "ar" : "en";
}

export async function getStrings(): Promise<{ lang: Lang; t: Strings }> {
  const lang = await getLang();
  return { lang, t: lang === "ar" ? ar : en };
}
