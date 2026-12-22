import { redirect } from "next/navigation";
import { getStrings } from "@/lib/i18n";
import { currentBusiness } from "@/lib/supabase";
import { StartForm } from "./form";

export default async function StartPage() {
  if (await currentBusiness()) redirect("/");
  const { t } = await getStrings();
  return <StartForm t={t} />;
}
