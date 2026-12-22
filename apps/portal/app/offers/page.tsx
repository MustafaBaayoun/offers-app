import { offerTitle, periodLabel, type Period } from "@offers/shared";
import { getStrings } from "@/lib/i18n";
import { requireBusiness, supabase } from "@/lib/supabase";
import { setOfferStatus } from "../actions";
import { OfferForm } from "./form";

export default async function OffersPage() {
  const business = await requireBusiness();
  const { lang, t } = await getStrings();
  const { data, error } = await (await supabase())
    .from("offers")
    .select("id, title_en, title_ar, percent_off, points_price, period, ends_at, status")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const now = new Date();
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Beirut", dateStyle: "medium" });
  return (
    <>
      <h1>{t.offers}</h1>
      {data.length === 0 ? <p className="muted">{t.noOffers}</p> : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>{t.offer}</th><th>{t.percent}</th><th>{t.pointsPrice}</th><th>{t.period}</th><th>{t.ends}</th><th></th><th></th></tr>
            </thead>
            <tbody>
              {data.map((offer) => {
                const ended = new Date(offer.ends_at) <= now;
                const live = offer.status === "live";
                return (
                  <tr key={offer.id}>
                    <td>{offerTitle(offer, lang)}</td>
                    <td>{offer.percent_off}%</td>
                    <td>{offer.points_price || t.free}</td>
                    <td>{periodLabel[lang][offer.period as Period]}</td>
                    <td><bdi>{day.format(new Date(offer.ends_at))}</bdi></td>
                    <td>{ended ? t.ended : t[offer.status as "live" | "paused" | "draft"]}</td>
                    <td>
                      {!ended && (
                        <form action={setOfferStatus.bind(null, offer.id, live ? "paused" : "live")}>
                          <button className="plain">{live ? t.pause : t.resume}</button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <h2>{t.newOffer}</h2>
      <OfferForm t={t} lang={lang} />
    </>
  );
}
