import { money, offerTitle } from "@offers/shared";
import { getStrings } from "@/lib/i18n";
import { requireBusiness, supabase } from "@/lib/supabase";

type Row = {
  offer_id: string; claimed: number; redeemed: number;
  sales_usd: number; discount_usd: number; sales_lbp: number; discount_lbp: number;
};

export default async function Dashboard() {
  const business = await requireBusiness();
  const { lang, t } = await getStrings();
  const client = await supabase();
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const [stats, offers] = await Promise.all([
    client.rpc("offer_stats", { p_business_id: business.id, p_since: since.toISOString() }),
    client.from("offers").select("id, title_en, title_ar").eq("business_id", business.id),
  ]);
  if (stats.error || offers.error) throw new Error((stats.error ?? offers.error)!.message);
  const rows = (stats.data as Row[]).sort((a, b) => b.redeemed - a.redeemed || b.claimed - a.claimed);
  const titles = new Map(offers.data.map((o) => [o.id, offerTitle(o, lang)]));
  const sum = (key: Exclude<keyof Row, "offer_id">) => rows.reduce((total, row) => total + Number(row[key]), 0);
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
      <div className="stats">
        <div className="card"><span>{t.claimed}</span><b>{sum("claimed")}</b></div>
        <div className="card"><span>{t.redeemed}</span><b>{sum("redeemed")}</b></div>
        <div className="card"><span>{t.sales}</span><b>{both(sum("sales_usd"), sum("sales_lbp"))}</b></div>
        <div className="card"><span>{t.discounts}</span><b>{both(sum("discount_usd"), sum("discount_lbp"))}</b></div>
      </div>
      <h2>{t.byOffer}</h2>
      {rows.length === 0 ? <p className="muted">{t.noOffers}</p> : (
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
      )}
    </>
  );
}
