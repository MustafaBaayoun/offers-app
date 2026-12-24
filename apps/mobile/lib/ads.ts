// Web has no rewarded ads. Phones use ads.native.ts.
export type AdResult = "earned" | "closed" | "no_ad";

export const adsAvailable: boolean = false;

export async function watchAd(_playerId: string): Promise<AdResult> {
  return "no_ad";
}
