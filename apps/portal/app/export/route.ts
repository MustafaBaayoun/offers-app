import { offerTitle } from "@offers/shared";
import { getStrings } from "@/lib/i18n";
import { requireBusiness, supabase } from "@/lib/supabase";

const pageSize = 1000; // Supabase returns at most this many rows at a time.

// Quotes every value, and stops a spreadsheet from running an offer title as a formula.
const cell = (value: unknown) => {
  const text = String(value);
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

export async function GET() {
  const business = await requireBusiness();
  const { lang, t } = await getStrings();
  const client = await supabase();
  const time = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Beirut", dateStyle: "short", timeStyle: "short" });
  const lines = [[t.date, t.offer, t.percent, t.currency, t.bill, t.discount, t.sales]];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await client.rpc("export_redemptions", { p_business_id: business.id })
      .order("redeemed_at").order("id").range(from, from + pageSize - 1);
    if (error) return new Response(error.message, { status: error.message === "plan_required" ? 403 : 500 });
    for (const r of data) {
      const digits = r.currency === "LBP" ? 0 : 2;
      lines.push([
        time.format(new Date(r.redeemed_at)), offerTitle(r, lang), r.percent_off, r.currency,
        Number(r.bill_amount).toFixed(digits), Number(r.discount_amount).toFixed(digits),
        (r.bill_amount - r.discount_amount).toFixed(digits),
      ]);
    }
    if (data.length < pageSize) break;
  }
  // The mark at the start makes Excel read Arabic correctly.
  return new Response("\ufeff" + lines.map((line) => line.map(cell).join(",")).join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="sales.csv"' },
  });
}
