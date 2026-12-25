import { errorText, money, offerTitle, type Currency } from "@offers/shared";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { latinDigits, readBill } from "../../../lib/input";
import { useApp } from "../../../lib/session";
import { supabase } from "../../../lib/supabase";
import { Button, Card, Choice, Field, Txt, styles } from "../../../lib/ui";

type Coupon = { title_en: string; title_ar: string; percent_off: number };
type Receipt = { discount_amount: number; amount_due: number };

export default function Redeem() {
  const { lang, t, b } = useApp();
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [bill, setBill] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [, requestCamera] = useCameraPermissions();
  const scanned = useRef(false); // The camera reports the same code many times.
  const amount = readBill(bill, currency);

  // The camera must not stay on behind another tab.
  useFocusEffect(useCallback(() => () => setScanning(false), []));

  const startScan = async () => {
    setError("");
    const { granted } = await requestCamera();
    scanned.current = false;
    if (granted) setScanning(true);
    else setError(t.allowCamera);
  };

  const check = async (value: string) => {
    setError("");
    setBusy(true);
    const { data, error: failure } = await supabase.rpc("check_coupon", { p_code: value }).single<Coupon>();
    setBusy(false);
    if (failure) setError(errorText(failure, lang));
    else setCoupon(data);
  };

  const confirm = async () => {
    if (amount === null) return setError(errorText({ message: "bill_invalid" }, lang));
    setError("");
    setBusy(true);
    const { data, error: failure } = await supabase
      .rpc("redeem_coupon", { p_code: code, p_bill: amount, p_currency: currency }).single<Receipt>();
    setBusy(false);
    if (failure) setError(errorText(failure, lang));
    else setReceipt(data);
  };

  const reset = () => {
    setCode("");
    setCoupon(null);
    setReceipt(null);
    setBill("");
    setError("");
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card>
          {receipt ? (
            <>
              <Txt title>{b.done}</Txt>
              <Txt muted>{b.collect}</Txt>
              <Text style={styles.percent}>{money(receipt.amount_due, currency, lang)}</Text>
              <Txt muted>{b.discount}: {money(receipt.discount_amount, currency, lang)}</Txt>
              <Button label={b.next} onPress={reset} />
            </>
          ) : coupon ? (
            <>
              <Txt title>{offerTitle(coupon, lang)}</Txt>
              <Txt muted>{coupon.percent_off}% {b.off}</Txt>
              <Choice label={b.currency} value={currency} onChange={setCurrency}
                options={[{ value: "USD", label: "USD" }, { value: "LBP", label: "LBP" }]} />
              <Field label={b.bill} value={bill} onChangeText={(text) => { setBill(text); setError(""); }} keyboardType="decimal-pad" maxLength={20} autoFocus />
              {amount !== null && <Txt muted>{t.billRead}: {money(amount, currency, lang)}</Txt>}
              {!!error && <Txt error>{error}</Txt>}
              <Button label={b.confirm} busy={busy} onPress={confirm} />
              <Button kind="plain" label={b.cancel} onPress={reset} />
            </>
          ) : (
            <>
              {scanning && (
                <View style={{ height: 280, borderRadius: 10, overflow: "hidden" }}>
                  <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                    onMountError={() => { setScanning(false); setError(b.noCamera); }}
                    onBarcodeScanned={({ data }) => {
                      if (scanned.current) return;
                      scanned.current = true;
                      setScanning(false);
                      setCode(data);
                      check(data);
                    }} />
                </View>
              )}
              <Button kind={scanning ? "outline" : "main"} label={scanning ? b.stopScan : b.scan} onPress={() => (scanning ? setScanning(false) : startScan())} />
              <Field label={b.code} value={code} onChangeText={(text) => setCode(latinDigits(text))} autoCapitalize="characters" autoCorrect={false}
                autoComplete="off" maxLength={20} />
              {!!error && <Txt error>{error}</Txt>}
              <Button kind="outline" label={b.check} busy={busy} disabled={!code.trim()} onPress={() => check(code)} />
            </>
          )}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
