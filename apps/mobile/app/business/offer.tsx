import { beirutDay, errorText, periodLabel, periods, readOffer, type OfferInput } from "@offers/shared";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useBusiness } from "../../lib/business";
import { latinDigits } from "../../lib/input";
import { useApp } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { Button, Card, Choice, Field, Txt, styles } from "../../lib/ui";

const empty: OfferInput = { title_en: "", title_ar: "", percent: "", points: "0", limit: "", lastDay: "", period: "seasonal" };

/** Adds an offer, or edits the one whose id is in the address. */
export default function OfferScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { lang, t, b } = useApp();
  const { business } = useBusiness();
  const router = useRouter();
  const [input, setInput] = useState<OfferInput | null>(id ? null : empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    supabase.from("offers")
      .select("title_en, title_ar, percent_off, points_price, period, ends_at, max_claims")
      .eq("id", id).eq("business_id", business.id).single()
      .then(({ data, error: failure }) => {
        if (failure) return setError(errorText({}, lang));
        setInput({
          title_en: data.title_en, title_ar: data.title_ar, percent: String(data.percent_off), points: String(data.points_price),
          limit: data.max_claims === null ? "" : String(data.max_claims), lastDay: beirutDay(new Date(data.ends_at)), period: data.period,
        });
      });
    // Loads once: changing the language must not undo what was typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!input) return error ? <ScrollView style={styles.screen} contentContainerStyle={styles.content}><Txt error>{error}</Txt></ScrollView> : <ActivityIndicator style={styles.screen} />;
  const set = (key: keyof OfferInput) => (value: string) => setInput({ ...input, [key]: value });
  const number = (key: "percent" | "points" | "limit") => (value: string) => set(key)(latinDigits(value));

  const save = async (status?: "live" | "draft") => {
    const offer = readOffer({ ...input, lastDay: latinDigits(input.lastDay.trim()) }, beirutDay(new Date()));
    if ("error" in offer) return setError(b[offer.error]);
    setError("");
    setBusy(true);
    const offers = supabase.from("offers");
    // Asking for the saved row turns an edit that changed nothing into an error.
    const { error: failure } = id
      ? await offers.update(offer.values).eq("id", id).select("id").single()
      : await offers.insert({ ...offer.values, business_id: business.id, status });
    setBusy(false);
    if (failure) setError(errorText(failure, lang));
    else router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: id ? b.editOffer : b.newOffer }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Field label={b.titleEn} value={input.title_en} onChangeText={set("title_en")} maxLength={100} />
          <Field label={b.titleAr} value={input.title_ar} onChangeText={set("title_ar")} maxLength={100} />
          <Field label={b.percent} value={input.percent} onChangeText={number("percent")} keyboardType="number-pad" maxLength={3} />
          <Field label={t.lastDay} value={input.lastDay} onChangeText={set("lastDay")} placeholder={beirutDay(new Date())}
            keyboardType="numbers-and-punctuation" maxLength={10} />
          <Field label={b.limit} value={input.limit} onChangeText={number("limit")} keyboardType="number-pad" maxLength={7} />
          <Txt muted>{b.limitHelp}</Txt>
          <Field label={b.pointsPrice} value={input.points} onChangeText={number("points")} keyboardType="number-pad" maxLength={7} />
          <Txt muted>{b.pointsHelp}</Txt>
          <Choice label={b.period} value={input.period} onChange={set("period")}
            options={periods.map((period) => ({ value: period, label: periodLabel[lang][period] }))} />
          {id && <Txt muted>{b.editHelp}</Txt>}
          {!!error && <Txt error>{error}</Txt>}
          {id ? <Button label={b.save} busy={busy} onPress={() => save()} /> : (
            <>
              <Button label={b.publish} busy={busy} onPress={() => save("live")} />
              <Button kind="outline" label={b.saveDraft} busy={busy} onPress={() => save("draft")} />
            </>
          )}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
