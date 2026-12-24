import { errorText } from "@offers/shared";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { isRealDate, latinDigits } from "../lib/input";
import { useApp } from "../lib/session";
import { supabase } from "../lib/supabase";
import { Button, Card, Field, Txt, styles } from "../lib/ui";

/** Asks players who joined with Google or a phone number for what the email sign-up form collects. */
export default function Profile() {
  const { session, lang, t, profileSaved } = useApp();
  const [name, setName] = useState<string>(session?.user.user_metadata.full_name ?? "");
  const [birthDate, setBirthDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const birthday = latinDigits(birthDate.trim());
    if (!isRealDate(birthday)) return setError(t.badDate);
    setError("");
    setBusy(true);
    const { error: failure } = await supabase.rpc("complete_profile", { p_display_name: name.trim(), p_birth_date: birthday });
    setBusy(false);
    if (failure) setError(errorText(failure, lang));
    else profileSaved();
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card>
            <Txt title>{t.aboutYou}</Txt>
            <Txt muted>{t.aboutYouHelp}</Txt>
            <Field label={t.name} value={name} onChangeText={setName} autoComplete="name" maxLength={80} />
            <Field label={t.birthDate} value={birthDate} onChangeText={setBirthDate} placeholder="1995-04-30"
              keyboardType="numbers-and-punctuation" maxLength={10} />
            <Txt muted>{t.adult}</Txt>
            {!!error && <Txt error>{error}</Txt>}
            <Button label={t.save} busy={busy} onPress={save} />
            <Button kind="plain" label={t.logout} onPress={() => supabase.auth.signOut({ scope: "local" })} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
