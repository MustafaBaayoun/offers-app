import { offerTitle, salesCsv, type Sale } from "@offers/shared";
import { getStrings } from "@/lib/i18n";
import { requireBusiness, supabase } from "@/lib/supabase";

const pageSize = 1000; // Supabase returns at most this many rows at a time.

export async function GET() {
  const business = await requireBusiness();
  const { lang, t } = await getStrings();
  const client = await supabase();
  const sales: Sale[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await client.rpc("export_redemptions", { p_business_id: business.id })
      .order("redeemed_at").order("id").range(from, from + pageSize - 1);
    if (error) return new Response(error.message, { status: error.message === "plan_required" ? 403 : 500 });
    for (const row of data) sales.push({ ...row, title: offerTitle(row, lang) });
    if (data.length < pageSize) break;
  }
  return new Response(salesCsv(sales, t), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="sales.csv"' },
  });
}
