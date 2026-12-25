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
  percent: "Discount %", period: "Coupon type (one per player)", ends: "Last day", limit: "Number of uses (optional)",
  limitHelp: "Number of uses is how many players can get this coupon in total. Leave it empty for no limit.", uses: "Uses", usedUp: "Used up", edit: "Edit", editOffer: "Edit offer", pastDay: "The last day cannot be in the past.",
  editHelp: "Coupons that players already have keep their old discount and last day.", addedByUs: "Added by the app team", backToAdmin: "Back to Admin",
  adminOffersHelp: "Offers you add here go live without a plan. The business can see, edit and pause them.",
  pointsPrice: "Price in points", pointsHelp: "A price of 0 points means free. Offers that cost points can give up to 25% off.", free: "Free",
  publish: "Publish", pause: "Pause", resume: "Resume", live: "Live", paused: "Paused", draft: "Draft", ended: "Ended",
  code: "Coupon code", scan: "Scan with camera", stopScan: "Stop camera", noCamera: "The camera is not available. Type the code instead.",
  check: "Check code", off: "off", bill: "Bill total before discount", currency: "Currency", confirm: "Redeem coupon",
  done: "Coupon redeemed", collect: "Collect from the customer", discount: "Discount", next: "Next coupon", cancel: "Cancel",
  approve: "Approve", block: "Block", approved: "Approved", pendingShort: "Pending", blockedShort: "Blocked",
  plans: "Plans", perMonth: "per month", currentPlan: "Current plan", noPlan: "You do not have a plan yet.",
  until: "Paid until", noPlanBanner: "You need a plan to publish offers.", seePlans: "See plans",
  liveOffers: "Live offers", unlimited: "Unlimited live offers",
  totals: "Coupon and sales totals", trends: "Weekly sales and best offers", csv: "Download sales as a spreadsheet",
  choosePlan: "Choose", renewPlan: "Renew", planPhone: "Phone number we can call about payment",
  planHelp: "Prices are in US dollars. Your plan starts when we confirm your payment, and lasts one month. It does not renew by itself.",
  planChange: "A higher plan starts right away. A renewal or a lower plan starts when the months you paid for end. Offers that are already live stay live until their last day.",
  requested: "Waiting for payment", requestedHelp: "We will call you to arrange payment. You can choose another plan until then.", cancelRequest: "Cancel request",
  businesses: "Businesses", date: "Date", saveDraft: "Save as draft", planRequests: "Plan requests", noRequests: "No plan requests.", plan: "Plan", price: "Price", requestedOn: "Requested",
  confirmPaid: "Confirm payment", decline: "Decline", byWeek: "By week", week: "Week starting", bestOffers: "Growth and Pro also show weekly sales and your best offers.",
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
  percent: "نسبة الخصم %", period: "نوع القسيمة (واحدة لكل لاعب)", ends: "آخر يوم", limit: "عدد الاستخدامات (اختياري)",
  limitHelp: "عدد الاستخدامات هو مجموع اللاعبين الذين يمكنهم الحصول على هذه القسيمة. اتركه فارغًا إذا لم يكن هناك حد.", uses: "الاستخدامات", usedUp: "نفدت", edit: "تعديل", editOffer: "تعديل العرض", pastDay: "لا يمكن أن يكون آخر يوم في الماضي.",
  editHelp: "القسائم التي حصل عليها اللاعبون تحتفظ بخصمها وآخر يوم لها.", addedByUs: "أضافه فريق التطبيق", backToAdmin: "العودة إلى الإدارة",
  adminOffersHelp: "العروض التي تضيفها هنا تُنشر بلا اشتراك. يستطيع المتجر رؤيتها وتعديلها وإيقافها.",
  pointsPrice: "السعر بالنقاط", pointsHelp: "السعر 0 نقطة يعني مجانًا. العروض التي تكلف نقاطًا يمكن أن تمنح خصمًا حتى 25%.", free: "مجانًا",
  publish: "نشر", pause: "إيقاف مؤقت", resume: "استئناف", live: "منشور", paused: "متوقف", draft: "مسودة", ended: "منتهٍ",
  code: "رمز القسيمة", scan: "مسح بالكاميرا", stopScan: "إيقاف الكاميرا", noCamera: "الكاميرا غير متاحة. اكتب الرمز بدلًا من ذلك.",
  check: "تحقق من الرمز", off: "خصم", bill: "قيمة الفاتورة قبل الخصم", currency: "العملة", confirm: "صرف القسيمة",
  done: "تم صرف القسيمة", collect: "المبلغ المطلوب من الزبون", discount: "الخصم", next: "القسيمة التالية", cancel: "إلغاء",
  approve: "موافقة", block: "حظر", approved: "موافق عليه", pendingShort: "بالانتظار", blockedShort: "محظور",
  plans: "الاشتراكات", perMonth: "شهريًا", currentPlan: "اشتراكك الحالي", noPlan: "ليس لديك اشتراك بعد.",
  until: "مدفوع حتى", noPlanBanner: "تحتاج إلى اشتراك لنشر العروض.", seePlans: "عرض الاشتراكات",
  liveOffers: "العروض المنشورة", unlimited: "عروض منشورة بلا حد",
  totals: "مجموع القسائم والمبيعات", trends: "المبيعات الأسبوعية وأفضل العروض", csv: "تنزيل المبيعات كجدول بيانات",
  choosePlan: "اختيار", renewPlan: "تجديد", planPhone: "رقم هاتف نتصل بك عليه بشأن الدفع",
  planHelp: "الأسعار بالدولار الأميركي. يبدأ اشتراكك عندما نؤكد الدفع، ويستمر شهرًا واحدًا، ولا يتجدد تلقائيًا.",
  planChange: "يبدأ الاشتراك الأعلى فورًا. أما التجديد أو الاشتراك الأدنى فيبدأ بعد انتهاء الأشهر المدفوعة. تبقى العروض المنشورة حتى آخر يوم لها.",
  requested: "بانتظار الدفع", requestedHelp: "سنتصل بك لترتيب الدفع. يمكنك اختيار اشتراك آخر حتى ذلك الحين.", cancelRequest: "إلغاء الطلب",
  businesses: "المتاجر", date: "التاريخ", saveDraft: "حفظ كمسودة", planRequests: "طلبات الاشتراك", noRequests: "لا توجد طلبات اشتراك.", plan: "الاشتراك", price: "السعر", requestedOn: "تاريخ الطلب",
  confirmPaid: "تأكيد الدفع", decline: "رفض", byWeek: "حسب الأسبوع", week: "أسبوع يبدأ في", bestOffers: "يعرض اشتراكا Growth وPro أيضًا المبيعات الأسبوعية وأفضل عروضك.",
};

export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "ar" ? "ar" : "en";
}

export async function getStrings(): Promise<{ lang: Lang; t: Strings }> {
  const lang = await getLang();
  return { lang, t: lang === "ar" ? ar : en };
}
