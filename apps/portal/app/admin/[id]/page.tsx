import { beirutDay } from "@offers/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStrings } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { OfferForm } from "../../offers/form";
import { OfferList } from "../../offers/list";

export default async function BusinessOffersPage({ params }: PageProps<"/admin/[id]">) {
  const { id } = await params;
  const client = await supabase();
  if ((await client.rpc("is_admin")).data !== true) notFound();
  const { data: business } = await client.from("businesses").select("name").eq("id", id).maybeSingle();
  if (!business) notFound();
  const { lang, t } = await getStrings();
  return (
    <>
      <p><Link href="/admin">{t.backToAdmin}</Link></p>
      <h1>{t.offers}: {business.name}</h1>
      <p className="muted">{t.adminOffersHelp}</p>
      <OfferList businessId={id} />
      <h2>{t.newOffer}</h2>
      <OfferForm t={t} lang={lang} businessId={id} today={beirutDay(new Date())} />
    </>
  );
}
