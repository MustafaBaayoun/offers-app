import { getStrings } from "@/lib/i18n";
import { requireBusiness } from "@/lib/supabase";
import { Redeem } from "./redeem";

export default async function RedeemPage() {
  await requireBusiness();
  const { lang, t } = await getStrings();
  return <Redeem t={t} lang={lang} />;
}
