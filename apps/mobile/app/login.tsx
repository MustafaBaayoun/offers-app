import { errorText } from "@offers/shared";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useApp } from "../lib/session";
import { resetPassword, supabase } from "../lib/supabase";
import { Button, Card, Field, Txt, styles } from "../lib/ui";

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

type Step = "login" | "signup" | "confirm" | "forgot" | "reset";

export default function Login() {
  const { lang, t, setLang } = useApp();
  const [step, setStep] = useState<Step>("login");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const email = address.trim();
  const byCode = step === "confirm" || step === "reset";

  const show = (next: Step) => {
    setStep(next);
    setCode("");
    setError("");
    setNotice("");
    if (next === "reset") setPassword("");
  };

  /** Runs one request and shows its error. Returns whether it worked. */
  const run = async (request: () => PromiseLike<{ code?: string; message?: string } | null>) => {
    setError("");
    setNotice("");
    setBusy(true);
    const failure = await request();
    setBusy(false);
    if (failure?.code === "email_not_confirmed") show("confirm");
    if (failure) setError(errorText(failure, lang));
    return !failure;
  };

  const logIn = async () => (await supabase.auth.signInWithPassword({ email, password })).error;

  const submit = async () => {
    if (step === "signup" && !isRealDate(birthDate)) return setError(t.badDate);
    if ((step === "signup" || step === "reset") && password.length < 8) return setError(errorText({ code: "weak_password" }, lang));

    if (step === "login") await run(logIn);
    if (step === "signup") {
      let signedIn = false;
      const worked = await run(async () => {
        const { data, error: failure } = await supabase.auth.signUp({
          email, password, options: { data: { display_name: name.trim(), birth_date: birthDate } },
        });
        signedIn = !!data.session;
        return failure;
      });
      if (worked && !signedIn) show("confirm");
    }
    if (step === "confirm") await run(async () => (await supabase.auth.verifyOtp({ type: "signup", email, token: code.trim() })).error);
    if (step === "forgot" && (await run(async () => (await supabase.auth.resetPasswordForEmail(email)).error))) show("reset");
    if (step === "reset") await run(async () => (await resetPassword(email, code.trim(), password)) ?? (await logIn()));
  };

  const resend = async () => {
    const sent = await run(async () => step === "confirm"
      ? (await supabase.auth.resend({ type: "signup", email })).error
      : (await supabase.auth.resetPasswordForEmail(email)).error);
    if (sent) setNotice(t.resent);
  };

  const label = { login: t.login, signup: t.signup, confirm: t.confirmEmail, forgot: t.sendCode, reset: t.savePassword }[step];
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.percent, { marginTop: 32 }]}>{t.appName}</Text>
          <Txt muted>{t.tagline}</Txt>
          <Card>
            {step === "signup" && <Field label={t.name} value={name} onChangeText={setName} autoComplete="name" maxLength={80} />}
            {byCode ? (
              <>
                <Txt>{t.checkEmail} {email}</Txt>
                <Field label={t.code} value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code"
                  textContentType="oneTimeCode" maxLength={10} />
              </>
            ) : (
              <Field label={t.email} value={address} onChangeText={setAddress} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
            )}
            {(step === "login" || step === "signup" || step === "reset") && (
              <Field label={step === "reset" ? t.newPassword : t.password} value={password} onChangeText={setPassword} secureTextEntry
                autoComplete={step === "login" ? "current-password" : "new-password"} />
            )}
            {step === "signup" && (
              <>
                <Field label={t.birthDate} value={birthDate} onChangeText={setBirthDate} placeholder="1995-04-30"
                  keyboardType="numbers-and-punctuation" maxLength={10} />
                <Txt muted>{t.adult}</Txt>
              </>
            )}
            {!!error && <Txt error>{error}</Txt>}
            {!!notice && <Txt>{notice}</Txt>}
            <Button label={label} busy={busy} onPress={submit} />
            {byCode && <Button kind="plain" label={t.resend} busy={busy} onPress={resend} />}
            {byCode && <Txt muted>{t.codeHelp}</Txt>}
            {step === "login" && <Button kind="plain" label={t.noAccount} onPress={() => show("signup")} />}
            {step === "login" && <Button kind="plain" label={t.forgot} onPress={() => show("forgot")} />}
            {step !== "login" && (
              <Button kind="plain" label={step === "signup" ? t.haveAccount : t.backToLogin} onPress={() => show("login")} />
            )}
          </Card>
          <Button kind="plain" label={t.language} onPress={() => setLang(lang === "ar" ? "en" : "ar")} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
