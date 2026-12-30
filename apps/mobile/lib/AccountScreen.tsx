import { errorText, siteUrl } from "@offers/shared";
import { openBrowserAsync } from "expo-web-browser";
import { useState, type ReactNode } from "react";
import { errorText } from "@offers/shared";
import { useEffect, useState, type ReactNode } from "react";
import { ScrollView } from "react-native";
import { changeAdChoices, needsAdChoices } from "./ads";
import { useApp } from "./session";
import { supabase } from "./supabase";
import { Button, Card, Txt, styles } from "./ui";

/** The account page of both layouts. The business layout adds its own part at the top. */
export function AccountScreen({ children }: { children?: ReactNode }) {
  const { session, lang, t, setLang, mode, setMode } = useApp();
  const isPlayer = mode === "player";
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ownsBusiness, setOwnsBusiness] = useState(false);
  const [adChoices, setAdChoices] = useState(false);

  useEffect(() => { if (isPlayer) needsAdChoices().then(setAdChoices); }, [isPlayer]);

  const remove = async () => {
    setBusy(true);
    const { error: failure } = await supabase.rpc("delete_my_account");
    setBusy(false);
    setOwnsBusiness(failure?.message === "owns_business");
    if (failure) setError(errorText(failure, lang));
    else await supabase.auth.signOut({ scope: "local" });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
      <Card>
        <Txt>{session?.user.email || (session?.user.phone && `\u2066+${session.user.phone}\u2069`)}</Txt>
        <Button kind="outline" label={isPlayer ? t.toBusiness : t.toPlayer} onPress={() => setMode(isPlayer ? "business" : "player")} />
        <Button kind="plain" label={t.language} onPress={() => setLang(lang === "ar" ? "en" : "ar")} />
        <Button kind="plain" label={t.privacy} onPress={() => openBrowserAsync(`${siteUrl}/privacy`)} />
        {isPlayer && adChoices && <Button kind="plain" label={t.adChoices} onPress={() => { changeAdChoices().catch(() => {}); }} />}
        <Button kind="plain" label={t.logout} onPress={() => supabase.auth.signOut({ scope: "local" })} />
      </Card>
      <Card>
        {confirming ? (
          <>
            <Txt>{t.deleteWarning}</Txt>
            {!!error && <Txt error>{error}</Txt>}
            {ownsBusiness && <Button kind="outline" label={t.deleteHelp} onPress={() => openBrowserAsync(`${siteUrl}/delete-account`)} />}
            <Button kind="danger" label={t.deleteConfirm} busy={busy} onPress={remove} />
            <Button kind="plain" label={t.cancel} onPress={() => { setConfirming(false); setError(""); setOwnsBusiness(false); }} />
          </>
        ) : (
          <Button kind="danger" label={t.deleteAccount} onPress={() => setConfirming(true)} />
        )}
      </Card>
    </ScrollView>
  );
}
