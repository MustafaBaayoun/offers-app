import { redirect } from "next/navigation";
import { getStrings } from "@/lib/i18n";
import { currentUser } from "@/lib/supabase";
import { LoginForm } from "./form";

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  const { t } = await getStrings();
  return <LoginForm t={t} />;
}
