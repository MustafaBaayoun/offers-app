import { beirutDay } from "@offers/shared";
import { notFound } from "next/navigation";
import { getStrings } from "@/lib/i18n";
import { currentBusiness, supabase } from "@/lib/supabase";
import { OfferForm } from "../form";

export default async function EditOfferPage({ params }: PageProps<"/offers/[id]">) {
  const { id } = await params;
  const client = await supabase();
  const { data: offer } = await client
    .from("offers")
    .select("id, business_id, title_en, title_ar, percent_off, points_price, period, ends_at, max_claims, businesses(name)")
    .eq("id", id)
    .maybeSingle();
  // Live offers of other businesses can be read by everyone, but only their owner and admins can change them.
  const own = offer && (await currentBusiness())?.id === offer.business_id;
  if (!offer || (!own && (await client.rpc("is_admin")).data !== true)) notFound();
  const { lang, t } = await getStrings();
  return (
    <>
      <h1>{t.editOffer}</h1>
      <p className="muted">{(offer.businesses as unknown as { name: string }).name}</p>
      <OfferForm t={t} lang={lang} businessId={offer.business_id} today={beirutDay(new Date())}
        offer={{ ...offer, last_day: beirutDay(new Date(offer.ends_at)) }} backTo={own ? "/offers" : `/admin/${offer.business_id}`} />
    </>
  );
}
