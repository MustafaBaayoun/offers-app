import type { Metadata } from "next";
import Link from "next/link";
import { getStrings } from "@/lib/i18n";
import { activePlan } from "@/lib/plans";
import { currentBusiness, currentUser, supabase } from "@/lib/supabase";
import { logout, toggleLang } from "./actions";
import { Nav } from "./nav";
import "./globals.css";

export const metadata: Metadata = { title: "PerkPlay | Business portal" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { lang, t } = await getStrings();
  const user = await currentUser();
  const business = user && (await currentBusiness());
  const plan = business && (await activePlan(business.id));
  const isAdmin = user && (await (await supabase()).rpc("is_admin")).data === true;
  const links: Parameters<typeof Nav>[0]["links"] = [];
  if (business) {
    links.push({ href: "/", label: t.dashboard }, { href: "/offers", label: t.offers }, { href: "/redeem", label: t.redeem }, { href: "/plans", label: t.plans });
  }
  if (isAdmin) links.push({ href: "/admin", label: t.admin });
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body className={links.length > 0 ? "app" : undefined}>
        <header>
          <div className="logo">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <rect width="100" height="100" rx="22" fill="#183e34" />
              <g transform="rotate(-12 50 50)">
                <path fill="#c6ad76" d="M21 23H79a9 9 0 0 1 9 9V42a8 8 0 0 0 0 16V68a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9V58a8 8 0 0 0 0-16V32a9 9 0 0 1 9-9z" />
                <path fill="#183e34" d="M42 39.5c0-2.4 2.6-3.8 4.6-2.6l17 10.5c1.9 1.2 1.9 4 0 5.2l-17 10.5c-2 1.2-4.6-.2-4.6-2.6z" />
              </g>
            </svg>
            <div>
              <strong className="wordmark" dir="ltr">Perk<span>Play</span></strong>
              <small>{business?.name ?? t.portal}</small>
            </div>
          </div>
          {links.length > 0 && <Nav links={links} />}
          <div className="tools">
            <form action={toggleLang}>
              <button className="plain">{lang === "ar" ? "English" : "العربية"}</button>
            </form>
            {user && (
              <form action={logout}>
                <button className="plain">{t.logout}</button>
              </form>
            )}
          </div>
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
