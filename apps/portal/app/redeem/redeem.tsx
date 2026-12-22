"use client";

import { money, offerTitle, type Currency, type Lang } from "@offers/shared";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Strings } from "@/lib/i18n";
import { checkCoupon, redeemCoupon, type CouponInfo, type Receipt } from "../actions";

export function Redeem({ t, lang }: { t: Strings; lang: Lang }) {
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<CouponInfo | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [bill, setBill] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busy, startTransition] = useTransition();
  const video = useRef<HTMLVideoElement>(null);

  const check = (value: string) =>
    startTransition(async () => {
      setError("");
      const result = await checkCoupon(value);
      if ("error" in result) setError(result.error);
      else setCoupon(result.coupon);
    });

  const confirm = () =>
    startTransition(async () => {
      setError("");
      const result = await redeemCoupon(code, Number(bill), currency);
      if ("error" in result) setError(result.error);
      else setReceipt(result.receipt);
    });

  const reset = () => {
    setCode(""); setCoupon(null); setReceipt(null); setBill(""); setError("");
  };

  useEffect(() => {
    if (!scanning || !video.current) return;
    let stopped = false;
    let stop = () => {};
    (async () => {
      const { default: QrScanner } = await import("qr-scanner");
      if (stopped || !video.current) return;
      const scanner = new QrScanner(video.current, ({ data }) => {
        stop();
        setScanning(false);
        setCode(data);
        check(data);
      }, { preferredCamera: "environment", highlightScanRegion: true });
      stop = () => scanner.destroy();
      await scanner.start();
    })().catch(() => {
      if (stopped) return;
      setScanning(false);
      setError(t.noCamera);
    });
    return () => { stopped = true; stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts only with the camera switch
  }, [scanning]);

  if (receipt) {
    return (
      <div className="card narrow stack" role="status">
        <h1>{t.done}</h1>
        <div>
          <p className="muted">{t.collect}</p>
          <p className="due"><bdi>{money(receipt.amount_due, currency, lang)}</bdi></p>
        </div>
        <p className="muted">{t.discount}: <bdi>{money(receipt.discount_amount, currency, lang)}</bdi></p>
        <button onClick={reset}>{t.next}</button>
      </div>
    );
  }

  if (coupon) {
    return (
      <form className="card narrow stack" onSubmit={(e) => { e.preventDefault(); confirm(); }}>
        <div>
          <h1>{offerTitle(coupon, lang)}</h1>
          <p className="muted">{coupon.percent_off}% {t.off}</p>
        </div>
        <label>
          {t.bill}
          <input type="number" inputMode="decimal" min={currency === "USD" ? "0.01" : "1"} step={currency === "USD" ? "0.01" : "1"} max="999999999999"
            value={bill} onChange={(e) => setBill(e.target.value)} dir="ltr" required autoFocus />
        </label>
        <label>
          {t.currency}
          <select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option value="USD">USD</option>
            <option value="LBP">LBP</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{t.confirm}</button>
        <button type="button" className="plain" onClick={reset}>{t.cancel}</button>
      </form>
    );
  }

  return (
    <form className="card narrow stack" onSubmit={(e) => { e.preventDefault(); check(code); }}>
      <h1>{t.redeem}</h1>
      {scanning && <video ref={video} muted playsInline />}
      <button type="button" className="quiet" onClick={() => { setError(""); setScanning(!scanning); }}>
        {scanning ? t.stopScan : t.scan}
      </button>
      <label>
        {t.code}
        <input className="code" value={code} onChange={(e) => setCode(e.target.value)} dir="ltr"
          autoComplete="off" autoCapitalize="characters" spellCheck={false} required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{t.check}</button>
    </form>
  );
}
