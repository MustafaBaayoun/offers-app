import { bestFirst, money, offerTitle, type OfferStats } from "@offers/shared";
import Link from "next/link";
import { getStrings } from "@/lib/i18n";
import { activePlan } from "@/lib/plans";
import { requireBusiness, supabase } from "@/lib/supabase";

type Week = { week: string; redeemed: number; sales_usd: number; sales_lbp: number };

export default async function Dashboard() {
  const business = await requireBusiness();
  const { lang, t } = await getStrings();
  const client = await supabase();
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const plan = (await activePlan(business.id))?.plan;
  const reports = plan === "growth" || plan === "pro";
  const [stats, offers, weekly] = await Promise.all([
    client.rpc("offer_stats", { p_business_id: business.id, p_since: since.toISOString() }),
    client.from("offers").select("id, title_en, title_ar").eq("business_id", business.id),
    reports ? client.rpc("weekly_sales", { p_business_id: business.id }) : null,
  ]);
  const error = stats.error ?? offers.error ?? weekly?.error;
  if (error) throw new Error(error.message);
  const rows = bestFirst(stats.data as OfferStats[]);
  const titles = new Map(offers.data!.map((o) => [o.id, offerTitle(o, lang)]));
  const sum = (key: Exclude<keyof OfferStats, "offer_id">) => rows.reduce((total, row) => total + Number(row[key]), 0);
  const both = (usd: number, lbp: number) => (
    <>
      <bdi>{money(usd, "USD", lang)}</bdi>
      {lbp > 0 && <><br /><bdi>{money(lbp, "LBP", lang)}</bdi></>}
    </>
  );
  return (
    <>
      <h1>{t.dashboard}</h1>
      <p className="muted">{t.last30}. {t.salesNote}</p>
      <div className="hero">
        <span>{t.sales}</span>
        <b>{both(sum("sales_usd"), sum("sales_lbp"))}</b>
        <span>{t.discounts}: <bdi>{money(sum("discount_usd"), "USD", lang)}</bdi>
          {sum("discount_lbp") > 0 && <> + <bdi>{money(sum("discount_lbp"), "LBP", lang)}</bdi></>}</span>
      </div>
      <div className="stats">
        <div className="card"><span>{t.claimed}</span><b>{sum("claimed")}</b></div>
        <div className="card"><span>{t.redeemed}</span><b>{sum("redeemed")}</b></div>
      </div>
      {plan === "pro" && <p className="muted"><a href="/export" download>{t.csv}</a></p>}
      {!reports && <p className="muted">{t.bestOffers} <Link href="/plans">{t.seePlans}</Link></p>}
      {weekly && (
        <>
          <h2>{t.byWeek}</h2>
          <div className="scroll">
            <table>
              <thead><tr><th>{t.week}</th><th>{t.redeemed}</th><th>{t.sales}</th></tr></thead>
              <tbody>
                {(weekly.data as Week[]).map((w) => (
                  <tr key={w.week}>
                    <td><bdi>{w.week}</bdi></td>
                    <td>{w.redeemed}</td>
                    <td>{both(Number(w.sales_usd), Number(w.sales_lbp))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {reports && <h2>{t.byOffer}</h2>}
      {reports && (rows.length === 0 ? <p className="muted">{t.noOffers}</p> : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>{t.offer}</th><th>{t.claimed}</th><th>{t.redeemed}</th><th>{t.sales}</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.offer_id}>
                  <td>{titles.get(row.offer_id)}</td>
                  <td>{row.claimed}</td>
                  <td>{row.redeemed}</td>
                  <td>{both(Number(row.sales_usd), Number(row.sales_lbp))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
