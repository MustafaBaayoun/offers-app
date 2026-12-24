import type { Lang } from "@offers/shared";

const en = {
  appName: "Offers", tagline: "Discounts at shops near you", login: "Log in", signup: "Create account",
  name: "Name", email: "Email", password: "Password", birthDate: "Birth date (YYYY-MM-DD)",
  badDate: "Enter your birth date like 1995-04-30.", adult: "You need to be 18 or older to claim offers.",
  haveAccount: "I already have an account", noAccount: "Create a new account",
  checkEmail: "We sent an email to", code: "Code from the email", confirmEmail: "Confirm email", resend: "Send a new email", resent: "We sent a new email.",
  codeHelp: "If the email has a link and no code, open the link and then log in. No email? Check spam, or you may already have an account.",
  forgot: "Forgot your password?", sendCode: "Send reset email", newPassword: "New password", savePassword: "Save password", backToLogin: "Back to log in",
  offers: "Offers", coupons: "Coupons", account: "Account", off: "off", until: "Until", claim: "Get coupon",
  claimed: "Coupon saved", noOffers: "No offers right now. Pull down to check again.",
  noCoupons: "Coupons you get from offers appear here.", use: "Use now", used: "Used", expired: "Expired",
  showStaff: "Show this to the staff", newCodeIn: "New code in", redeemed: "Coupon redeemed. Enjoy!",
  language: "العربية", logout: "Log out", deleteAccount: "Delete my account",
  deleteWarning: "This deletes your account and coupons for good.", deleteConfirm: "Yes, delete it", cancel: "Cancel",
  games: "Games", play: "Play", playAgain: "Play again", ready: "Ready?", score: "Score", best: "Best",
  birdGame: "Little Bird", birdHelp: "Tap to flap between the pipes. Catch stars in a row to multiply your score.",
  roadGame: "Cross the Road", roadHelp: "Tap to hop forward, and use the arrows to dodge the cars. Quick hops in a row multiply your score.",
  left: "Left", right: "Right", forward: "Forward", back: "Back",
  combo: "Combo", longestCombo: "Longest combo", comboBonus: "Extra score from combos", secondChances: "Second chances",
  heartEarned: "Second chance!", saved: "Saved! Keep going", heartHelp: "A combo of 10 earns a second chance ♥ that saves you from a crash.",
};
export type Strings = typeof en;

const ar: Strings = {
  appName: "عروض", tagline: "خصومات في متاجر قريبة منك", login: "تسجيل الدخول", signup: "إنشاء حساب",
  name: "الاسم", email: "البريد الإلكتروني", password: "كلمة المرور", birthDate: "تاريخ الميلاد (سنة-شهر-يوم)",
  badDate: "اكتب تاريخ ميلادك بهذا الشكل: 1995-04-30.", adult: "يجب أن يكون عمرك 18 سنة أو أكثر للحصول على العروض.",
  haveAccount: "لدي حساب", noAccount: "إنشاء حساب جديد",
  checkEmail: "أرسلنا رسالة إلى", code: "الرمز من الرسالة", confirmEmail: "تأكيد البريد", resend: "إرسال رسالة جديدة", resent: "أرسلنا رسالة جديدة.",
  codeHelp: "إذا كان في الرسالة رابط بلا رمز، فافتح الرابط ثم سجّل الدخول. لم تصلك رسالة؟ تحقق من البريد غير المرغوب فيه، أو قد يكون لديك حساب بالفعل.",
  forgot: "نسيت كلمة المرور؟", sendCode: "إرسال رسالة إعادة التعيين", newPassword: "كلمة المرور الجديدة", savePassword: "حفظ كلمة المرور", backToLogin: "العودة إلى تسجيل الدخول",
  offers: "العروض", coupons: "القسائم", account: "الحساب", off: "خصم", until: "حتى", claim: "احصل على القسيمة",
  claimed: "تم حفظ القسيمة", noOffers: "لا توجد عروض الآن. اسحب للأسفل للتحديث.",
  noCoupons: "ستظهر هنا القسائم التي تحصل عليها.", use: "استخدمها الآن", used: "مستعملة", expired: "منتهية",
  showStaff: "أظهر هذا الرمز للموظف", newCodeIn: "رمز جديد خلال", redeemed: "تم صرف القسيمة. بالهناء!",
  language: "English", logout: "تسجيل الخروج", deleteAccount: "حذف حسابي",
  deleteWarning: "سيُحذف حسابك وقسائمك نهائيًا.", deleteConfirm: "نعم، احذفه", cancel: "إلغاء",
  games: "الألعاب", play: "العب", playAgain: "العب مرة أخرى", ready: "جاهز؟", score: "النتيجة", best: "أفضل نتيجة",
  birdGame: "العصفور الصغير", birdHelp: "اضغط ليرفرف العصفور بين الأنابيب. التقط نجومًا متتالية لمضاعفة نتيجتك.",
  roadGame: "اعبر الطريق", roadHelp: "اضغط للقفز إلى الأمام، واستخدم الأسهم لتفادي السيارات. القفزات السريعة المتتالية تضاعف نتيجتك.",
  left: "يسار", right: "يمين", forward: "إلى الأمام", back: "إلى الخلف",
  combo: "سلسلة", longestCombo: "أطول سلسلة", comboBonus: "نتيجة إضافية من السلاسل", secondChances: "الفرص الثانية",
  heartEarned: "فرصة ثانية!", saved: "نجوت! أكمل اللعب", heartHelp: "سلسلة من 10 تمنحك فرصة ثانية ♥ تنقذك من الاصطدام.",
};

export const strings: Record<Lang, Strings> = { en, ar };
