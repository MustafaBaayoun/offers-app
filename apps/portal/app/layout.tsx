import type { Metadata } from "next";
import Link from "next/link";
import { getStrings } from "@/lib/i18n";
import { activePlan } from "@/lib/plans";
import { currentBusiness, currentUser, supabase } from "@/lib/supabase";
import { logout, toggleLang } from "./actions";
import "./globals.css";

export const metadata: Metadata = { title: "Business portal" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { lang, t } = await getStrings();
  const user = await currentUser();
  const business = user && (await currentBusiness());
  const plan = business && (await activePlan(business.id));
  const isAdmin = user && (await (await supabase()).rpc("is_admin")).data === true;
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body>
        <header>
          <strong>{business?.name ?? t.portal}</strong>
          <nav>
            {business && (
              <>
                <Link href="/">{t.dashboard}</Link>
                <Link href="/offers">{t.offers}</Link>
                <Link href="/redeem">{t.redeem}</Link>
                <Link href="/plans">{t.plans}</Link>
              </>
            )}
            {isAdmin && <Link href="/admin">{t.admin}</Link>}
          </nav>
          <form action={toggleLang}>
            <button className="plain">{lang === "ar" ? "English" : "العربية"}</button>
          </form>
          {user && (
            <form action={logout}>
              <button className="plain">{t.logout}</button>
            </form>
          )}
        </header>
        <main>
          {business && business.status !== "approved" && (
            <p className="banner">{business.status === "pending" ? t.pending : t.blocked}</p>
          )}
          {business && business.status !== "blocked" && !plan && (
            <p className="banner">{t.noPlanBanner} <Link href="/plans">{t.seePlans}</Link></p>
          )}
          {children}
        </main>
      </body>
    </html>
  );
}
