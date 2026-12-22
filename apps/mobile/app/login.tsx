import { errorText } from "@offers/shared";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useApp } from "../lib/session";
import { supabase } from "../lib/supabase";
import { Button, Card, Field, Txt, styles } from "../lib/ui";

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export default function Login() {
  const { lang, t, setLang } = useApp();
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submit = async () => {
    setError("");
    setNotice("");
    if (signup && !isRealDate(birthDate)) return setError(t.badDate);
    if (signup && password.length < 8) return setError(errorText({ code: "weak_password" }, lang));
    setBusy(true);
    const credentials = { email: email.trim(), password };
    const { data, error: failure } = signup
      ? await supabase.auth.signUp({ ...credentials, options: { data: { display_name: name.trim(), birth_date: birthDate } } })
      : await supabase.auth.signInWithPassword(credentials);
    setBusy(false);
    if (failure) setError(errorText(failure, lang));
    else if (!data.session) setNotice(t.checkEmail);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.percent, { marginTop: 32 }]}>{t.appName}</Text>
          <Txt muted>{t.tagline}</Txt>
          <Card>
            {signup && <Field label={t.name} value={name} onChangeText={setName} autoComplete="name" maxLength={80} />}
            <Field label={t.email} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
            <Field label={t.password} value={password} onChangeText={setPassword} secureTextEntry
              autoComplete={signup ? "new-password" : "current-password"} />
            {signup && (
              <>
                <Field label={t.birthDate} value={birthDate} onChangeText={setBirthDate} placeholder="1995-04-30"
                  keyboardType="numbers-and-punctuation" maxLength={10} />
                <Txt muted>{t.adult}</Txt>
              </>
            )}
            {!!error && <Txt error>{error}</Txt>}
            {!!notice && <Txt>{notice}</Txt>}
            <Button label={signup ? t.signup : t.login} busy={busy} onPress={submit} />
            <Button kind="plain" label={signup ? t.haveAccount : t.noAccount} onPress={() => { setSignup(!signup); setError(""); }} />
          </Card>
          <Button kind="plain" label={t.language} onPress={() => setLang(lang === "ar" ? "en" : "ar")} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
