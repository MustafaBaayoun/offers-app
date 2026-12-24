import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Lang } from "@offers/shared";
import type { Session } from "@supabase/supabase-js";
import { getLocales } from "expo-localization";
import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { strings, type Strings } from "./strings";
import { supabase } from "./supabase";

type App = { session: Session | null; ready: boolean; needsProfile: boolean; profileSaved: () => void; lang: Lang; t: Strings; setLang: (lang: Lang) => void };
const AppContext = createContext<App | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>(getLocales()[0]?.languageCode === "ar" ? "ar" : "en");

  useEffect(() => {
    Promise.all([
      supabase.auth.getSession().then(({ data }) => setSession(data.session)),
      AsyncStorage.getItem("lang").then((saved) => {
        if (saved === "ar" || saved === "en") setLangState(saved);
      }),
    ]).finally(() => setReady(true));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  // Google and phone logins have no birth date yet. If this check fails, the player can still use the app.
  const userId = session?.user.id;
  useEffect(() => {
    setNeedsProfile(false);
    if (!userId) return;
    let current = true;
    supabase.from("profiles").select("birth_date").eq("id", userId).maybeSingle().then(({ data }) => {
      if (current && data) setNeedsProfile(!data.birth_date);
    });
    return () => { current = false; };
  }, [userId]);

  const setLang = (next: Lang) => {
    setLangState(next);
    AsyncStorage.setItem("lang", next);
  };

  const profileSaved = () => setNeedsProfile(false);
  return (
    <AppContext value={{ session, ready, needsProfile, profileSaved, lang, t: strings[lang], setLang }}>{children}</AppContext>
  );
}

export function useApp(): App {
  const app = use(AppContext);
  if (!app) throw new Error("useApp needs AppProvider");
  return app;
}
