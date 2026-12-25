import { errorText, type Business } from "@offers/shared";
import { useState } from "react";
import { latinDigits } from "./input";
import { useApp } from "./session";
import { supabase } from "./supabase";
import { Button, Card, Field, Txt } from "./ui";

/** Registers a business, or edits the details of the given one. */
export function BusinessForm({ business, onSaved }: { business?: Business; onSaved: () => Promise<unknown> }) {
  const { lang, t, b } = useApp();
  const [name, setName] = useState(business?.name ?? "");
  const [category, setCategory] = useState(business?.category ?? "");
  const [city, setCity] = useState(business?.city ?? "");
  const [phone, setPhone] = useState(business?.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const values = { name: name.trim(), category: category.trim(), city: city.trim(), phone: latinDigits(phone.trim()) };
  const complete = [values.name, values.category, values.city].every((value) => value.length >= 2);

  const save = async () => {
    setBusy(true);
    setError("");
    setSaved(false);
    // Asking for the saved row turns an edit that changed nothing into an error.
    const { error: failure } = business
      ? await supabase.from("businesses").update(values).eq("id", business.id).select("id").single()
      : await supabase.rpc("create_business", {
        p_name: values.name, p_category: values.category, p_city: values.city, p_phone: values.phone,
      });
    if (failure) setError(errorText(failure, lang));
    else {
      await onSaved();
      setSaved(true);
    }
    setBusy(false);
  };

  return (
    <Card>
      {!business && <Txt title>{b.startTitle}</Txt>}
      <Field label={b.name} value={name} onChangeText={setName} maxLength={80} />
      <Field label={b.category} value={category} onChangeText={setCategory} maxLength={40} />
      <Field label={b.city} value={city} onChangeText={setCity} maxLength={60} />
      <Field label={b.phone} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" maxLength={30} />
      {!!error && <Txt error>{error}</Txt>}
      {saved && <Txt>{t.changesSaved}</Txt>}
      <Button label={b.save} busy={busy} disabled={!complete} onPress={save} />
    </Card>
  );
}
