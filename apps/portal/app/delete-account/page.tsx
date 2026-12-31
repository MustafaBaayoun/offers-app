import type { Lang } from "@offers/shared";
import type { Metadata } from "next";
import { getLang } from "@/lib/i18n";
import { Legal, type Section } from "../legal";

export const metadata: Metadata = { title: "Delete your PerkPlay account" };

const steps: Record<Lang, { title: string; note: string; sections: Section[] }> = {
  en: {
    title: "Delete your PerkPlay account", note: "You can do this without the app.",
    sections: [
      { title: "In the app", text: "Open Account, press \"Delete my account\", then \"Yes, delete it\". Your account is deleted right away." },
      { title: "Without the app", text: "Send an email to the address below with the subject \"Delete my account\". Write from the email address of your account, or include the phone number you log in with. We may ask you to confirm that the account is yours. We delete it within 30 days." },
      { title: "If you own a business", text: "Business accounts are closed by email, so that customers with open coupons are not left without an answer. Include the name of the business. We delete the business, its offers and its sales records together with your account." },
      { title: "What is deleted", points: [
        "Deleted: your name, email address, phone number, birth date, points, points history and game rounds.",
        "Kept without any link to you: the coupons you claimed, and the total, discount and time of coupons that shops redeemed, because those shops need their sales records.",
        "Kept in scrambled form: your email address or phone number and your phone's ID, with the offers you claimed and the ads and game rounds of the last day you used them. It only stops the same coupon or daily limit from being used twice, and limits accounts per phone.",
        "Backups and technical logs are removed later, on our providers' normal schedule.",
      ] },
      { title: "Contact", text: "Send your request to:" },
    ],
  },
  ar: {
    title: "حذف حسابك في PerkPlay", note: "يمكنك فعل ذلك من دون التطبيق.",
    sections: [
      { title: "من التطبيق", text: "افتح صفحة الحساب، واضغط \"حذف حسابي\" ثم \"نعم، احذفه\". يُحذف حسابك فورًا." },
      { title: "من دون التطبيق", text: "أرسل رسالة إلى العنوان أدناه بعنوان \"حذف حسابي\". اكتب من البريد الإلكتروني الخاص بحسابك، أو اذكر رقم الهاتف الذي تسجّل الدخول به. قد نطلب منك تأكيد أن الحساب لك. نحذفه خلال 30 يومًا." },
      { title: "إذا كنت تملك متجرًا", text: "تُغلق حسابات المتاجر بالبريد الإلكتروني، كي لا يبقى الزبائن الذين لديهم قسائم سارية بلا جواب. اذكر اسم المتجر. نحذف المتجر وعروضه وسجلات مبيعاته مع حسابك." },
      { title: "ما الذي يُحذف", points: [
        "يُحذف: اسمك وبريدك الإلكتروني ورقم هاتفك وتاريخ ميلادك ونقاطك وسجل النقاط وجولات اللعب.",
        "يبقى من دون أي ربط بك: القسائم التي حصلت عليها، وقيمة القسائم التي صرفتها المتاجر وخصمها ووقتها، لأن المتاجر تحتاج إلى سجلات مبيعاتها.",
        "يبقى بصيغة مشفّرة: بريدك الإلكتروني أو رقم هاتفك ومعرّف جهازك، مع العروض التي حصلت عليها وإعلانات وجولات آخر يوم استخدمتها فيه. الغرض الوحيد منع استعمال القسيمة نفسها أو الحد اليومي مرتين، والحد من عدد الحسابات على الهاتف الواحد.",
        "تُزال النسخ الاحتياطية والسجلات التقنية لاحقًا وفق المواعيد المعتادة لمزوّدي خدماتنا.",
      ] },
      { title: "التواصل", text: "أرسل طلبك إلى:" },
    ],
  },
};

export default async function DeleteAccount() {
  return <Legal {...steps[await getLang()]} />;
}
