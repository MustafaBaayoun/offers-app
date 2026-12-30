import { handle, type AdKey } from "./handler.ts";

const KEYS_URL = "https://www.gstatic.com/admob/reward/verifier-keys.json";
// The Android rewarded ad unit. ADMOB_AD_UNITS replaces it, for example to add iOS.
const AD_UNITS = "9387160454";
const HOUR = 60 * 60 * 1000;
let cache: { keys: AdKey[]; at: number } = { keys: [], at: 0 };

async function loadKeys(fresh: boolean): Promise<AdKey[]> {
  const age = Date.now() - cache.at;
  // Google rotates keys and allows 24 hours of caching. Unknown keys refresh at most once a minute.
  if (age > 12 * HOUR || (fresh && age > 60_000)) {
    const response = await fetch(KEYS_URL);
    if (!response.ok) throw new Error(`Google keys: ${response.status}`);
    cache = { keys: (await response.json()).keys, at: Date.now() };
  }
  return cache.keys;
}

async function grant(transactionId: string, playerId: string): Promise<string> {
  const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/grant_ad_reward`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(secret ? { apikey: secret } : { apikey: legacy!, authorization: `Bearer ${legacy}` }),
    },
    body: JSON.stringify({ p_transaction_id: transactionId, p_player_id: playerId }),
  });
  if (!response.ok) throw new Error(`grant_ad_reward: ${response.status} ${await response.text()}`);
  return await response.json();
}

Deno.serve(async (request) => {
  try {
    const adUnits = (Deno.env.get("ADMOB_AD_UNITS") ?? AD_UNITS).split(",").map((unit) => unit.trim()).filter(Boolean);
    return await handle(request.url, { loadKeys, adUnits, grant });
  } catch (error) {
    console.error(error);
    return new Response("Try again", { status: 500 });
  }
});
