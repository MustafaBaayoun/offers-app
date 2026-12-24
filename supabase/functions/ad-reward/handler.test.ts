import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { test } from "node:test";
import { handle } from "./handler.ts";

const google = generateKeyPairSync("ec", { namedCurve: "P-256" });
const stranger = generateKeyPairSync("ec", { namedCurve: "P-256" });
const keys = [{ keyId: 7, base64: google.publicKey.export({ type: "spki", format: "der" }).toString("base64") }];
const PLAYER = "5b6d8868-846b-4c3c-a193-ed3c9c19e65d";

function callback(values: Record<string, string> = {}, key = google.privateKey, keyId = "7") {
  const text = new URLSearchParams({
    ad_network: "5450213213286189855", ad_unit: "2747237135", reward_amount: "10", reward_item: "points",
    timestamp: "1797930000000", transaction_id: "abc123", user_id: PLAYER, ...values,
  }).toString();
  return `https://x.test/ad-reward?${text}&signature=${sign("sha256", Buffer.from(text), key).toString("base64url")}&key_id=${keyId}`;
}

async function run(url: string) {
  const granted: string[][] = [];
  const response = await handle(url, {
    adUnits: ["2747237135"], loadKeys: async () => keys,
    grant: async (...args) => { granted.push(args); return "granted"; },
  });
  return { status: response.status, granted };
}

test("a real confirmation grants once per call", async () => {
  // Signatures vary in length, so try many.
  for (let i = 0; i < 200; i++) {
    const { status, granted } = await run(callback({ transaction_id: `t${i}` }));
    assert.equal(status, 200);
    assert.deepEqual(granted, [[`t${i}`, PLAYER]]);
  }
});

test("changed, forged and unsigned calls are refused", async () => {
  const other = PLAYER.replace("5b", "6c");
  for (const url of [
    callback().replace(PLAYER, other),
    callback().replace("transaction_id=abc123", "transaction_id=abc124"),
    callback({}, stranger.privateKey),
    callback({}, google.privateKey, "8"),
    callback().replace(/signature=[^&]+/, "signature=%%%"),
    callback().split("&signature=")[0],
    "https://x.test/ad-reward",
  ]) {
    const { status, granted } = await run(url);
    assert.ok(status === 403 || status === 400, url);
    assert.equal(granted.length, 0);
  }
});

test("text added after the signature is not used", async () => {
  const { granted } = await run(`${callback()}&transaction_id=extra&user_id=${PLAYER}`);
  assert.deepEqual(granted, [["abc123", PLAYER]]);
});

test("other apps' ads and calls without a player are ignored", async () => {
  for (const values of [{ ad_unit: "999" }, { user_id: "" }, { user_id: "not-a-player" }]) {
    const { status, granted } = await run(callback(values));
    assert.equal(status, 200);
    assert.equal(granted.length, 0);
  }
});
