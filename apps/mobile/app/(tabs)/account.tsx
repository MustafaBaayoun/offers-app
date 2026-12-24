import { errorText } from "@offers/shared";
import { useState } from "react";
import { ScrollView } from "react-native";
import { useApp } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { Button, Card, Txt, styles } from "../../lib/ui";

export default function Account() {
  const { session, lang, t, setLang } = useApp();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const remove = async () => {
    setBusy(true);
    const { error: failure } = await supabase.rpc("delete_my_account");
    setBusy(false);
    if (failure) setError(errorText(failure, lang));
    else await supabase.auth.signOut({ scope: "local" });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card>
        <Txt>{session?.user.email || (session?.user.phone && `\u2066+${session.user.phone}\u2069`)}</Txt>
        <Button kind="plain" label={t.language} onPress={() => setLang(lang === "ar" ? "en" : "ar")} />
        <Button kind="plain" label={t.logout} onPress={() => supabase.auth.signOut({ scope: "local" })} />
      </Card>
      <Card>
        {confirming ? (
          <>
            <Txt>{t.deleteWarning}</Txt>
            {!!error && <Txt error>{error}</Txt>}
            <Button kind="danger" label={t.deleteConfirm} busy={busy} onPress={remove} />
            <Button kind="plain" label={t.cancel} onPress={() => { setConfirming(false); setError(""); }} />
          </>
        ) : (
          <Button kind="danger" label={t.deleteAccount} onPress={() => setConfirming(true)} />
        )}
      </Card>
    </ScrollView>
  );
}
