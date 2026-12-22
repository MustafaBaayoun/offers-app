import { notFound } from "next/navigation";
import { getStrings } from "@/lib/i18n";
import { supabase, type Business } from "@/lib/supabase";
import { setBusinessStatus } from "../actions";

export default async function AdminPage() {
  const client = await supabase();
  if ((await client.rpc("is_admin")).data !== true) notFound();
  const { t } = await getStrings();
  const { data, error } = await client
    .from("businesses")
    .select("id, name, category, city, phone, status")
    .order("status")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const label = { pending: t.pendingShort, approved: t.approved, blocked: t.blockedShort };
  return (
    <>
      <h1>{t.admin}</h1>
      <div className="scroll">
        <table>
          <thead>
            <tr><th>{t.name}</th><th>{t.category}</th><th>{t.city}</th><th>{t.phone}</th><th></th><th></th></tr>
          </thead>
          <tbody>
            {(data as Business[]).map((b) => {
              const next = b.status === "approved" ? "blocked" : "approved";
              return (
                <tr key={b.id}>
                  <td>{b.name}</td><td>{b.category}</td><td>{b.city}</td><td><bdi>{b.phone}</bdi></td>
                  <td>{label[b.status]}</td>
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
