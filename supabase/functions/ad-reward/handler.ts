// AdMob calls this address after a player finishes a rewarded ad.
// https://developers.google.com/admob/android/ssv

export type AdKey = { keyId: number; base64: string };
export type Options = {
  /** Google's current public keys. `fresh` asks to skip any cache. */
  loadKeys: (fresh: boolean) => Promise<AdKey[]>;
  /** Our own ad unit numbers. Google signs confirmations for every AdMob app, so others must be ignored. */
  adUnits: string[];
  grant: (transactionId: string, playerId: string) => Promise<string>;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function handle(url: string, options: Options): Promise<Response> {
  const query = url.split("?")[1] ?? "";
  // The signature covers the exact text before it, so check the raw query and read values only from that part.
  const [signed, tail, ...extra] = query.split("&signature=");
  if (!signed || !tail || extra.length) return new Response("Missing signature", { status: 400 });
  const end = new URLSearchParams(`signature=${tail}`);
  if (!(await isFromGoogle(signed, end.get("signature")!, end.get("key_id") ?? "", options.loadKeys))) {
    return new Response("Invalid signature", { status: 403 });
  }

  const params = new URLSearchParams(signed);
  const player = params.get("user_id") ?? "";
  const transaction = params.get("transaction_id") ?? "";
  // Still answer 200: AdMob's own test button sends a made-up ad unit and expects success.
  if (!options.adUnits.includes(params.get("ad_unit") ?? "") || !UUID.test(player) || !transaction) {
    return new Response("Ignored");
  }
  // A database failure throws, which becomes a 500, and AdMob then tries again.
  return new Response(await options.grant(transaction, player));
}

async function isFromGoogle(text: string, signature: string, keyId: string, loadKeys: Options["loadKeys"]) {
  const find = (keys: AdKey[]) => keys.find((key) => String(key.keyId) === keyId);
  const key = find(await loadKeys(false)) ?? find(await loadKeys(true));
  if (!key) return false;
  try {
    const algorithm = { name: "ECDSA", namedCurve: "P-256" };
    const publicKey = await crypto.subtle.importKey("spki", decode(key.base64), algorithm, false, ["verify"]);
    return await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" }, publicKey, derToRaw(decode(signature)), new TextEncoder().encode(text),
    );
  } catch {
    return false; // Not valid base64 or not a signature at all.
  }
}

function decode(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

/** Google sends two DER integers; the browser crypto API wants two plain 32-byte numbers. */
function derToRaw(der: Uint8Array): Uint8Array<ArrayBuffer> {
  const raw = new Uint8Array(64);
  let at = 2;
  for (const half of [0, 32]) {
    if (der[0] !== 0x30 || der[at] !== 0x02) throw new Error("Not a DER signature");
    let number = der.subarray(at + 2, at + 2 + der[at + 1]);
    at += 2 + der[at + 1];
    while (number.length > 32 && number[0] === 0) number = number.subarray(1);
    raw.set(number, half + 32 - number.length);
  }
  return raw;
}
