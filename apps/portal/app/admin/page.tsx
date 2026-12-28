import { money, planName, type Business, type Plan } from "@offers/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStrings } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { dayFormat } from "@/lib/plans";
import { cancelPlanRequest, setBusinessStatus } from "../actions";
import { ConfirmButton } from "./confirm";

export default async function AdminPage() {
  const client = await supabase();
  if ((await client.rpc("is_admin")).data !== true) notFound();
  const { lang, t } = await getStrings();
  const { data, error } = await client
    .from("businesses")
    .select("id, name, category, city, phone, status")
    .order("status")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const requests = await client
    .from("business_subscriptions")
    .select("id, plan, price_usd, requested_at, businesses(name, phone)")
    .is("starts_at", null)
    .order("requested_at");
  if (requests.error) throw new Error(requests.error.message);
  const label = { pending: t.pendingShort, approved: t.approved, blocked: t.blockedShort };
  return (
    <>
      <h1>{t.admin}</h1>
      <h2>{t.planRequests}</h2>
      {requests.data.length === 0 ? <p className="muted">{t.noRequests}</p> : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>{t.name}</th><th>{t.phone}</th><th>{t.plan}</th><th>{t.price}</th><th>{t.requestedOn}</th><th></th><th></th></tr>
            </thead>
            <tbody>
              {requests.data.map((r) => {
                const business = r.businesses as unknown as Pick<Business, "name" | "phone">;
                return (
                  <tr key={r.id}>
                    <td>{business.name}</td><td><bdi>{business.phone}</bdi></td>
                    <td>{planName[r.plan as Plan]}</td><td><bdi>{money(Number(r.price_usd), "USD", lang)}</bdi></td>
                    <td><bdi>{dayFormat.format(new Date(r.requested_at))}</bdi></td>
                    <td><ConfirmButton id={r.id} label={t.confirmPaid} /></td>
                    <td>
                      <form action={cancelPlanRequest.bind(null, r.id)}>
                        <button className="plain">{t.decline}</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <h2>{t.businesses}</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr><th>{t.name}</th><th>{t.category}</th><th>{t.city}</th><th>{t.phone}</th><th></th><th></th><th></th></tr>
          </thead>
          <tbody>
            {(data as Business[]).map((b) => {
              const next = b.status === "approved" ? "blocked" : "approved";
              return (
                <tr key={b.id}>
                  <td>{b.name}</td><td>{b.category}</td><td>{b.city}</td><td><bdi>{b.phone}</bdi></td>
                  <td><span className={b.status === "approved" ? "pill" : "pill quiet"}>{label[b.status]}</span></td>
                  <td><Link href={`/admin/${b.id}`}>{t.offers}</Link></td>
                  <td>
                    <form action={setBusinessStatus.bind(null, b.id, next)}>
                      <button className="plain">{next === "approved" ? t.approve : t.block}</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
