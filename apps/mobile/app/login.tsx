import { errorText, isRealDate, siteUrl } from "@offers/shared";
import { openBrowserAsync } from "expo-web-browser";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GoogleLogo } from "../lib/GoogleLogo";
import { latinDigits, lebaneseMobile } from "../lib/input";
import { useApp } from "../lib/session";
import { loginMethods, resetPassword, sendPhoneCode, signInWithGoogle, supabase, type LoginMethods } from "../lib/supabase";
import { Brand, Button, Card, Field, Txt, styles } from "../lib/ui";

type Step = "login" | "signup" | "confirm" | "forgot" | "reset" | "phone" | "phoneCode";

export default function Login() {
  const { lang, t, setLang, mode, setMode } = useApp();
  const isPlayer = mode === "player";
  const [step, setStep] = useState<Step>("login");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [number, setNumber] = useState("");
  const [methods, setMethods] = useState<LoginMethods>({ google: false, phone: false });
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const email = address.trim();
  const phone = lebaneseMobile(number);
  const token = latinDigits(code.trim());
  const birthday = latinDigits(birthDate.trim());
  const byPhone = step === "phone" || step === "phoneCode";
  const byCode = step === "confirm" || step === "reset" || step === "phoneCode";

  useEffect(() => {
    loginMethods().then(setMethods);
  }, []);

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
    if (step === "signup" && isPlayer && !isRealDate(birthday)) return setError(t.badDate);
    if ((step === "signup" || step === "reset") && password.length < 8) return setError(errorText({ code: "weak_password" }, lang));

    if (step === "login") await run(logIn);
    if (step === "signup") {
      let signedIn = false;
      const worked = await run(async () => {
        const { data, error: failure } = await supabase.auth.signUp({
          email, password, options: isPlayer ? { data: { display_name: name.trim(), birth_date: birthday } } : undefined,
        });
        signedIn = !!data.session;
        return failure;
      });
      if (worked && !signedIn) show("confirm");
    }
    if (step === "confirm") await run(async () => (await supabase.auth.verifyOtp({ type: "signup", email, token })).error);
    if (step === "forgot" && (await run(async () => (await supabase.auth.resetPasswordForEmail(email)).error))) show("reset");
    if (step === "reset") await run(async () => (await resetPassword(email, token, password)) ?? (await logIn()));
    if (step === "phone") {
      if (!phone) return setError(t.badPhone);
      if (await run(() => sendPhoneCode(phone))) show("phoneCode");
    }
    if (step === "phoneCode") await run(async () => (await supabase.auth.verifyOtp({ type: "sms", phone: phone!, token })).error);
  };

  const resend = async () => {
    const sent = await run(async () => step === "phoneCode" ? sendPhoneCode(phone!) : step === "confirm"
      ? (await supabase.auth.resend({ type: "signup", email })).error
      : (await supabase.auth.resetPasswordForEmail(email)).error);
    if (sent) setNotice(step === "phoneCode" ? t.resentCode : t.resent);
  };

  const label = {
    login: t.login, signup: t.signup, confirm: t.confirmEmail, forgot: t.sendCode, reset: t.savePassword,
    phone: t.sendPhoneCode, phoneCode: t.confirmPhone,
  }[step];
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Brand />
          <Txt muted>{isPlayer ? t.tagline : t.businessTagline}</Txt>
          <Card>
            {step === "signup" && isPlayer && <Field label={t.name} value={name} onChangeText={setName} autoComplete="name" maxLength={80} />}
            {byCode ? (
              <>
                <Txt>{byPhone ? `${t.checkPhone} \u2066${phone}\u2069` : `${t.checkEmail} ${email}`}</Txt>
                <Field label={byPhone ? t.phoneCode : t.code} value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code"
                  textContentType="oneTimeCode" maxLength={10} />
              </>
            ) : byPhone ? (
              <>
                <Field label={t.phone} value={number} onChangeText={setNumber} placeholder="70 123 456" autoComplete="tel"
                  keyboardType="phone-pad" maxLength={24} />
                <Txt muted>{t.phoneHelp}</Txt>
              </>
            ) : (
              <Field label={t.email} value={address} onChangeText={setAddress} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
            )}
            {(step === "login" || step === "signup" || step === "reset") && (
              <Field label={step === "reset" ? t.newPassword : t.password} value={password} onChangeText={setPassword} secureTextEntry
                autoComplete={step === "login" ? "current-password" : "new-password"} />
            )}
            {step === "signup" && isPlayer && (
              <>
                <Field label={t.birthDate} value={birthDate} onChangeText={setBirthDate} placeholder="1995-04-30"
                  keyboardType="numbers-and-punctuation" maxLength={10} />
                <Txt muted>{t.adult}</Txt>
              </>
            )}
            {!!error && <Txt error>{error}</Txt>}
            {!!notice && <Txt>{notice}</Txt>}
            <Button label={label} busy={busy} onPress={submit} />
            {byCode && <Button kind="plain" label={byPhone ? t.resendCode : t.resend} busy={busy} onPress={resend} />}
            {byCode && !byPhone && <Txt muted>{t.codeHelp}</Txt>}
            {step === "login" && <Button kind="plain" label={t.noAccount} onPress={() => show("signup")} />}
            {step === "login" && <Button kind="plain" label={t.forgot} onPress={() => show("forgot")} />}
            {step !== "login" && (
              <Button kind="plain" label={step === "signup" ? t.haveAccount : t.backToLogin} onPress={() => show("login")} />
            )}
          </Card>
          {(step === "login" || step === "signup") && (methods.google || methods.phone) && (
            <Card>
              <Txt muted>{t.orContinue}</Txt>
              {methods.google && <Button kind="outline" icon={<GoogleLogo />} label={t.google} busy={busy} onPress={() => run(signInWithGoogle)} />}
              {methods.phone && <Button kind="outline" label={t.usePhone} busy={busy} onPress={() => show("phone")} />}
            </Card>
          )}
          <Button kind="plain" label={isPlayer ? t.toBusiness : t.toPlayer} onPress={() => setMode(isPlayer ? "business" : "player")} />
          <Button kind="plain" label={t.privacy} onPress={() => openBrowserAsync(`${siteUrl}/privacy`)} />
          <Button kind="plain" label={t.language} onPress={() => setLang(lang === "ar" ? "en" : "ar")} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
