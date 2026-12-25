import { businessStrings, offerTitle, salesCsv, type Lang, type Sale } from "@offers/shared";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { supabase } from "./supabase";

const pageSize = 1000; // Supabase returns at most this many rows at a time.

/** Makes a spreadsheet of every sale and opens the phone's share menu for it. Returns the error, if any. */
export async function shareSales(businessId: string, lang: Lang): Promise<{ message?: string } | null> {
  const sales: Sale[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.rpc("export_redemptions", { p_business_id: businessId })
      .order("redeemed_at").order("id").range(from, from + pageSize - 1);
    if (error) return error;
    for (const row of data) sales.push({ ...row, title: offerTitle(row, lang) });
    if (data.length < pageSize) break;
  }
  try {
    const file = new File(Paths.cache, "sales.csv");
    file.create({ overwrite: true });
    await file.write(salesCsv(sales, businessStrings[lang]));
    await Sharing.shareAsync(file.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text" });
    return null;
  } catch {
    return {};
  }
}
