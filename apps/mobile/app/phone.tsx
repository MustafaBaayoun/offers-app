import { errorText } from "@offers/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { latinDigits, lebaneseMobile } from "../lib/input";
import { useApp } from "../lib/session";
import { sendNewPhoneCode, supabase } from "../lib/supabase";
import { Button, Card, Field, Txt, styles } from "../lib/ui";

/** Adds a confirmed phone number to the account, which the first coupon needs. */
export default function Phone() {
  const { lang, t } = useApp();
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const run = async (request: () => PromiseLike<{ code?: string; message?: string } | null>) => {
    setError("");
    setNotice("");
    setBusy(true);
    const failure = await request();
    setBusy(false);
    if (failure) setError(errorText(failure, lang));
    return !failure;
  };

  const send = async () => {
    const phone = lebaneseMobile(number);
    if (!phone) return setError(t.badPhone);
    if (await run(() => sendNewPhoneCode(phone))) setSentTo(phone);
  };
  const resend = async () => {
    if (await run(() => sendNewPhoneCode(sentTo!))) setNotice(t.resentCode);
  };
  const confirm = async () => {
    const token = latinDigits(code.trim());
    if (await run(async () => (await supabase.auth.verifyOtp({ type: "phone_change", phone: sentTo!, token })).error)) router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Txt muted>{t.addPhoneHelp}</Txt>
          {sentTo ? (
            <>
              <Txt>{`${t.checkPhone} \u2066${sentTo}\u2069`}</Txt>
              <Field label={t.phoneCode} value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code"
                textContentType="oneTimeCode" maxLength={10} />
            </>
          ) : (
            <Field label={t.phone} value={number} onChangeText={setNumber} placeholder="70 123 456" autoComplete="tel"
              keyboardType="phone-pad" maxLength={24} />
          )}
          {!!error && <Txt error>{error}</Txt>}
          {!!notice && <Txt>{notice}</Txt>}
          <Button label={sentTo ? t.confirmNumber : t.sendPhoneCode} busy={busy} onPress={sentTo ? confirm : send} />
          {sentTo && <Button kind="plain" label={t.resendCode} busy={busy} onPress={resend} />}
          {sentTo && <Button kind="plain" label={t.changeNumber} onPress={() => { setSentTo(null); setCode(""); setError(""); setNotice(""); }} />}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
