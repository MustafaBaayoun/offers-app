import { businessStrings, type BusinessStrings, type Lang } from "@offers/shared";
import { cookies } from "next/headers";

export type Strings = BusinessStrings;

export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "ar" ? "ar" : "en";
}

export async function getStrings(): Promise<{ lang: Lang; t: Strings }> {
  const lang = await getLang();
  return { lang, t: businessStrings[lang] };
}
