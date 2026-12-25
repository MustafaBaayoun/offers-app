import { beirutDay } from "@offers/shared";
import { getStrings } from "@/lib/i18n";
import { requireBusiness } from "@/lib/supabase";
import { OfferForm } from "./form";
import { OfferList } from "./list";

export default async function OffersPage() {
  const business = await requireBusiness();
  const { lang, t } = await getStrings();
  return (
    <>
      <h1>{t.offers}</h1>
      <OfferList businessId={business.id} />
      <h2>{t.newOffer}</h2>
      <OfferForm t={t} lang={lang} businessId={business.id} today={beirutDay(new Date())} />
    </>
  );
}
