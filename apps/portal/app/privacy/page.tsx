import type { Lang } from "@offers/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/i18n";
import { Legal, type Section } from "../legal";

export const metadata: Metadata = { title: "PerkPlay privacy policy" };

// Keep this in step with what the apps collect, and with the Data safety form in Play Console.
const policy: Record<Lang, { title: string; note: string; link: string; sections: Section[] }> = {
  en: {
    title: "PerkPlay privacy policy", note: "Last updated: December 31, 2026", link: "How to delete your account",
    sections: [
      { title: "Who this covers", text: "PerkPlay is a phone app where players play games, earn points and get coupons for partner shops, and a website where those shops manage their offers. This policy covers both." },
      { title: "What we collect", points: [
        "Account: your email address or phone number, and your name if you give it. If you log in with Google, Google sends us your name, email address and profile picture link.",
        "Birth date: to check that you are 18 or older, because offers are for adults.",
        "Phone number and phone ID: we may ask you to confirm a mobile number before your first coupon. When you get a coupon, the app also sends your phone's ID, which we store only in scrambled form, to limit how many accounts get coupons on one phone.",
        "Activity: your points, finished game rounds, confirmed video ads and coupons.",
        "Purchases with a coupon: when a shop redeems your coupon, it enters the bill total. We store the total, the discount and the time.",
        "Businesses: the name, category, city, phone number, offers and plan of the business.",
        "Technical data: our hosting services record IP addresses and basic device details to run the service and stop abuse.",
      ] },
      { title: "What we do not collect", text: "We do not ask for your precise location, contacts, photos or payment card. A business can use the camera to scan coupon codes. The app reads the code on the phone and does not save or send the picture." },
      { title: "Ads", text: "The app shows small banner ads under the Games, Offers and Coupons lists, and video ads that you can choose to watch. Both come from Google AdMob. When you open one of these lists, Google collects your IP address (which can show your general area), your device's advertising ID, how you use the ads, and diagnostic data. Google uses this to show and measure ads and to prevent fraud. Where the law requires it, the app asks for your consent first, and you can change your choice under Account. When you watch a video ad, we send Google your account's random ID so that your points reach you. You can reset or delete the advertising ID in your phone's settings." },
      { title: "How we use your data", text: "We use it to run your account, give points and coupons, show businesses their sales, answer you, and prevent cheating. We do not sell your personal data." },
      { title: "Who receives it", points: [
        "Partner shops see the coupon you show them and their own sales totals. We do not give them your name, email address or phone number.",
        "Service providers store or send data for us: Supabase (database and login), Vercel (website), our email and text message senders, and Google (ads, and login if you choose it).",
        "Authorities, only when the law requires it.",
      ] },
      { title: "Security", text: "Data travels over encrypted connections. Access rules in the database let each player see only their own account, and each business only its own sales." },
      { title: "How long we keep it, and deletion", text: "We keep your data while you have an account. When you delete your account, your profile, points and game rounds are deleted. Shops keep the record of coupons they redeemed (total, discount and time), but it is no longer linked to you. To stop people from claiming the same coupon twice or restarting daily limits with a new account, we also keep a scrambled form of your email address or phone number, with the offers you claimed and how many ads and game rounds counted on the last day you used them. It does not show your address or number, we use it for nothing else, and we clear it after those offers have been over for 90 days. The scrambled phone ID is cleared after a year without a new coupon on that phone. Backups and technical logs are removed later, on our providers' normal schedule." },
      { title: "Your choices", text: "You can ask us to show, correct or delete your data. You can delete your account in the app under Account, or by email." },
      { title: "Children", text: "PerkPlay is for people aged 18 or older. If you believe a child has an account, write to us and we will delete it." },
      { title: "Changes and contact", text: "We update this page when something changes, and show the date at the top. For any question about privacy, write to us:" },
    ],
  },
  ar: {
    title: "سياسة خصوصية PerkPlay", note: "آخر تحديث: 31 كانون الأول 2026", link: "كيفية حذف حسابك",
    sections: [
      { title: "ما الذي تشمله هذه السياسة", text: "PerkPlay تطبيق هاتف يلعب فيه اللاعبون ويجمعون النقاط ويحصلون على قسائم لمتاجر شريكة، وموقع تدير فيه هذه المتاجر عروضها. تشمل هذه السياسة الاثنين معًا." },
      { title: "ما الذي نجمعه", points: [
        "الحساب: بريدك الإلكتروني أو رقم هاتفك، واسمك إذا أدخلته. إذا سجّلت الدخول باستخدام Google، ترسل إلينا Google اسمك وبريدك الإلكتروني ورابط صورتك.",
        "تاريخ الميلاد: للتأكد من أن عمرك 18 سنة أو أكثر، لأن العروض للبالغين.",
        "رقم الهاتف ومعرّف الجهاز: قد نطلب منك تأكيد رقم جوال قبل أول قسيمة. وعند الحصول على قسيمة يرسل التطبيق أيضًا معرّف هاتفك، ونحفظه بصيغة مشفّرة فقط، للحد من عدد الحسابات التي تحصل على قسائم على الهاتف الواحد.",
        "النشاط: نقاطك وجولات اللعب المكتملة وإعلانات الفيديو المؤكدة والقسائم.",
        "المشتريات بقسيمة: عندما يصرف المتجر قسيمتك يُدخل قيمة الفاتورة. نحفظ القيمة والخصم والوقت.",
        "المتاجر: اسم المتجر وفئته ومدينته ورقم هاتفه وعروضه واشتراكه.",
        "بيانات تقنية: تسجّل خدمات الاستضافة عناوين IP ومعلومات أساسية عن الجهاز لتشغيل الخدمة ومنع إساءة الاستخدام.",
      ] },
      { title: "ما الذي لا نجمعه", text: "لا نطلب موقعك الدقيق ولا جهات اتصالك ولا صورك ولا بطاقة الدفع. يستطيع المتجر استخدام الكاميرا لمسح رموز القسائم. يقرأ التطبيق الرمز على الهاتف ولا يحفظ الصورة ولا يرسلها." },
      { title: "الإعلانات", text: "يعرض التطبيق إعلانات صغيرة أسفل قوائم الألعاب والعروض والقسائم، وإعلانات فيديو يمكنك اختيار مشاهدتها. مصدرها جميعًا Google AdMob. عند فتح إحدى هذه القوائم تجمع Google عنوان IP (وقد يدل على منطقتك العامة) ومعرّف الإعلانات في جهازك وكيفية تفاعلك مع الإعلانات وبيانات تشخيصية. تستخدم Google ذلك لعرض الإعلانات وقياسها ومنع الاحتيال. وحيث يفرض القانون ذلك يطلب التطبيق موافقتك أولًا، ويمكنك تغيير اختيارك من صفحة الحساب. وعند مشاهدة إعلان فيديو نرسل إلى Google المعرّف العشوائي لحسابك كي تصل نقاطك إليك. يمكنك إعادة تعيين معرّف الإعلانات أو حذفه من إعدادات هاتفك." },
      { title: "كيف نستخدم بياناتك", text: "نستخدمها لتشغيل حسابك ومنح النقاط والقسائم وإظهار المبيعات للمتاجر والرد عليك ومنع الغش. لا نبيع بياناتك الشخصية." },
      { title: "من يحصل عليها", points: [
        "ترى المتاجر الشريكة القسيمة التي تعرضها عليها ومجموع مبيعاتها فقط. لا نعطيها اسمك ولا بريدك الإلكتروني ولا رقم هاتفك.",
        "مزوّدو خدمات يحفظون البيانات أو يرسلونها لصالحنا: Supabase (قاعدة البيانات وتسجيل الدخول) وVercel (الموقع) ومرسلو البريد والرسائل النصية وGoogle (الإعلانات، وتسجيل الدخول إذا اخترته).",
        "السلطات، فقط عندما يفرض القانون ذلك.",
      ] },
      { title: "الأمان", text: "تنتقل البيانات عبر اتصالات مشفّرة. وتسمح قواعد الوصول في قاعدة البيانات لكل لاعب برؤية حسابه فقط، ولكل متجر برؤية مبيعاته فقط." },
      { title: "مدة الاحتفاظ والحذف", text: "نحتفظ ببياناتك ما دام لديك حساب. عند حذف حسابك يُحذف ملفك ونقاطك وجولات لعبك. تحتفظ المتاجر بسجل القسائم التي صرفتها (القيمة والخصم والوقت) من دون أي ربط بك. ولمنع الحصول على القسيمة نفسها مرتين أو تجديد الحدود اليومية بحساب جديد، نحتفظ أيضًا بصيغة مشفّرة من بريدك الإلكتروني أو رقم هاتفك، مع العروض التي حصلت عليها وعدد الإعلانات وجولات اللعب المحتسبة في آخر يوم استخدمتها فيه. لا تُظهر هذه الصيغة بريدك أو رقمك، ولا نستخدمها لأي غرض آخر، ونمحوها بعد مرور 90 يومًا على انتهاء تلك العروض. ويُمحى معرّف الهاتف المشفّر بعد سنة من دون قسيمة جديدة على ذلك الهاتف. وتُزال النسخ الاحتياطية والسجلات التقنية لاحقًا وفق المواعيد المعتادة لمزوّدي خدماتنا." },
      { title: "خياراتك", text: "يمكنك أن تطلب منا عرض بياناتك أو تصحيحها أو حذفها. ويمكنك حذف حسابك من صفحة الحساب في التطبيق أو بالبريد الإلكتروني." },
      { title: "الأطفال", text: "PerkPlay مخصص لمن بلغوا 18 سنة أو أكثر. إذا كنت تعتقد أن لطفل حسابًا، فراسلنا وسنحذفه." },
      { title: "التغييرات والتواصل", text: "نحدّث هذه الصفحة عند حدوث أي تغيير ونضع التاريخ في أعلاها. لأي سؤال عن الخصوصية راسلنا:" },
    ],
  },
};

export default async function Privacy() {
  const { link, ...page } = policy[await getLang()];
  return (
    <>
      <Legal {...page} />
      <p className="prose"><Link href="/delete-account">{link}</Link></p>
    </>
  );
}
