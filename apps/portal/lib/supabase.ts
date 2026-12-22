import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

export const supabase = cache(async () => {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Pages cannot set cookies. proxy.ts already refreshed the session.
        }
      },
    },
  });
});

export type Business = {
  id: string;
  name: string;
  category: string;
  city: string;
  phone: string;
  status: "pending" | "approved" | "blocked";
};

export const currentUser = cache(async () => {
  const { data } = await (await supabase()).auth.getUser();
  return data.user;
});

export const currentBusiness = cache(async (): Promise<Business | null> => {
  const { data, error } = await (await supabase())
    .from("business_members")
    .select("businesses(id, name, category, city, phone, status)")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.businesses as unknown as Business) ?? null;
});

export async function requireBusiness(): Promise<Business> {
  if (!(await currentUser())) redirect("/login");
  return (await currentBusiness()) ?? redirect("/start");
}
