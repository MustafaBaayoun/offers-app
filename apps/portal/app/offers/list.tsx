import { offerState, offerTitle } from "@offers/shared";
import Link from "next/link";
import { getStrings } from "@/lib/i18n";
import { dayFormat } from "@/lib/plans";
import { supabase } from "@/lib/supabase";
import { StatusButton } from "./status";

// The offers of one business, for the business itself and for admins.
export async function OfferList({ businessId }: { businessId: string }) {
  const { lang, t } = await getStrings();
  const client = await supabase();
  const [offers, stats] = await Promise.all([
    client.from("offers")
      .select("id, title_en, title_ar, percent_off, points_price, ends_at, max_claims, status, added_by_admin, in_plan")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false }),
    client.rpc("offer_stats", { p_business_id: businessId, p_since: "-infinity" }),
  ]);
  const error = offers.error ?? stats.error;
  if (error) throw new Error(error.message);
  if (offers.data!.length === 0) return <p className="muted">{t.noOffers}</p>;
  const taken = new Map((stats.data as { offer_id: string; claimed: number }[]).map((row) => [row.offer_id, row.claimed]));
  const now = new Date();
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr><th>{t.offer}</th><th>{t.percent}</th><th>{t.pointsPrice}</th><th>{t.uses}</th><th>{t.ends}</th><th></th><th></th><th></th></tr>
        </thead>
        <tbody>
          {offers.data!.map((offer) => {
            const live = offer.status === "live";
            const used = taken.get(offer.id) ?? 0;
            const state = offerState(offer as Parameters<typeof offerState>[0], used, now);
            return (
              <tr key={offer.id}>
                <td>{offerTitle(offer, lang)}{offer.added_by_admin && <small>{t.addedByUs}</small>}</td>
                <td>{offer.percent_off}%</td>
                <td>{offer.points_price || t.free}</td>
                <td><bdi>{used} / {offer.max_claims ?? "∞"}</bdi></td>
                <td><bdi>{dayFormat.format(new Date(offer.ends_at))}</bdi></td>
                <td><span className={state === "live" ? "pill" : "pill quiet"}>{t[state]}</span>{state === "hidden" && <small>{t.hiddenHelp}</small>}</td>
                <td><Link href={`/offers/${offer.id}`}>{t.edit}</Link></td>
                <td>
                  {state !== "ended" && (
                    <StatusButton id={offer.id} next={live ? "paused" : "live"}
                      label={live ? t.pause : offer.status === "draft" ? t.publish : t.resume} />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
